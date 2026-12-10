// Actualiza el Cuadro de Informática y Varios con una planilla nueva
// "EXPEDIENTES INFORMATICA Y VARIOS" SIN perder lo que se cargó en el
// sistema. Sin --confirmar solo muestra qué haría.
//   node --experimental-detect-module prisma/actualizar-cuadro-iyv.js <planilla.xlsx> [--confirmar]
//
// - Cada fila de la planilla se busca en el cuadro por N° de expediente
//   (vigente, continuidad o renovación) en la misma solapa. Si está, se
//   actualiza con lo de la planilla (conserva su id y su historial, y
//   queda en el historial qué cambió); si no, se agrega.
// - Una celda vacía en la planilla no borra lo que ya tiene el cuadro, y
//   se conservan los campos que la planilla no trae (¿va a CAF?, partida,
//   resolución de la convocatoria, frenado, apertura...).
// - Las filas que en el sistema se movieron de bloque (vigente archivado,
//   continuidad que pasó a vigente...) no se tocan: ahí el sistema está
//   más al día que la planilla.
// - Emparejado: por la mayor cantidad de N° de expediente en común; las
//   filas sin N°, por objeto y organismo/destinatario.
// - Las filas del cuadro que no están en la planilla (ej. las dadas de alta
//   en el sistema) quedan como están.
// - Observaciones: las que vinieron de la planilla anterior se reemplazan
//   por las de esta; las que cargaron los usuarios en el sistema quedan.
// Todo en una transacción: si algo falla, no cambia nada.

const { randomUUID } = require("crypto");
const XLSX = require("xlsx");
const { PrismaClient } = require("@prisma/client");
const { leerCuadro } = require("./cargar-cuadro-iyv.js");
const { observacionesDeFila, USUARIO } = require("./migrar-observaciones-iyv.js");

const USUARIO_ACTUALIZACION = "Planilla actualizada";

async function main() {
  const args = process.argv.slice(2);
  const ruta = args.find(a => !a.startsWith("--"));
  const confirmar = args.includes("--confirmar");
  if (!ruta) throw new Error("Falta la ruta de la planilla");

  const lib = await import("../lib/cuadroIyV.js");
  const { datosFilaIyV, separarOcResolIyV, etiquetaCampoIyV, expsIyV, ORDEN_HOJAS_IYV } = lib;
  const { normalizarExp } = await import("../lib/numeroExpediente.js");
  const { filas: leidas, faltan } = leerCuadro(ruta);

  const prisma = new PrismaClient();
  try {
    const url = new URL(process.env.DATABASE_URL);
    console.log("Base:", url.hostname + url.pathname);
    if (faltan.length) console.log("No están estas hojas (no se cargan):", faltan.join(", "));

    const existentes = await prisma.filaCuadroIyV.findMany({ orderBy: [{ orden: "asc" }, { creadoEn: "asc" }] });
    const movidas = new Set((await prisma.movimientoCuadroIyV.findMany({
      where: { OR: [{ campo: "Vigente archivado" }, { campo: { startsWith: "Pasó de " } }] }, select: { filaId: true },
    })).map(m => m.filaId));
    const sinTildes = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const expsDe = d => new Set(expsIyV(d || {}).map(normalizarExp).filter(e => /\d/.test(e)));
    const firma = d => sinTildes(d?.objeto) + "|" + sinTildes(d?.organismo || d?.destinatario);

    // Emparejado: todos los pares (fila de la planilla, fila del cuadro) de
    // la misma solapa con N° en común, de más a menos N° compartidos; sin
    // N°, por objeto y organismo.
    const leidasConDatos = leidas.map((f, i) => {
      const crudo = separarOcResolIyV(f.hoja, f.datos) || f.datos;
      return { ...f, i, crudo, datos: datosFilaIyV(f.hoja, crudo) };
    });
    const pares = [];
    for (const l of leidasConDatos) {
      const el = expsDe(l.datos);
      for (const f of existentes) {
        if (f.hoja !== l.hoja) continue;
        const ef = expsDe(f.datos);
        const comunes = [...el].filter(e => ef.has(e)).length;
        const mismaFirma = firma(l.datos) === firma(f.datos) && !!sinTildes(l.datos.objeto);
        if (comunes) pares.push({ l, f, puntaje: comunes * 10 + (mismaFirma ? 1 : 0) });
        else if (!el.size && !ef.size && mismaFirma) pares.push({ l, f, puntaje: 1 });
      }
    }
    pares.sort((a, b) => b.puntaje - a.puntaje || a.l.i - b.l.i);
    const pareja = new Map();
    const usadas = new Set();
    for (const { l, f } of pares) {
      if (pareja.has(l.i) || usadas.has(f.id)) continue;
      pareja.set(l.i, f);
      usadas.add(f.id);
    }
    const salteadas = [];
    const actualizar = [];
    const crear = [];
    const observaciones = [];
    const vistas = new Set();
    let sinCambios = 0;

    for (const f of leidasConDatos) {
      const { crudo, datos } = f;
      const previa = pareja.get(f.i) || null;
      const conObs = { ...crudo, ...datos };
      const id = previa?.id || randomUUID();
      for (const o of observacionesDeFila(lib, { id, hoja: f.hoja }, conObs)) {
        if (vistas.has(o.clave + "\n" + o.texto)) continue;
        vistas.add(o.clave + "\n" + o.texto);
        observaciones.push({ ...o, usuario: USUARIO });
      }
      // Movida de bloque en el sistema: los datos quedan como están.
      if (previa && movidas.has(previa.id)) { salteadas.push(previa); continue; }
      if (!previa) { crear.push({ id, hoja: f.hoja, orden: f.orden, datos }); continue; }
      // Lo de la planilla pisa; lo que la planilla deja vacío (o no trae) se conserva.
      const nuevos = { ...(previa.datos || {}), ...datos };
      const claves = new Set([...Object.keys(previa.datos || {}), ...Object.keys(nuevos)]);
      const cambios = [...claves]
        .filter(k => String(previa.datos?.[k] ?? "") !== String(nuevos[k] ?? ""))
        .map(k => ({ campo: etiquetaCampoIyV(f.hoja, k), anterior: previa.datos?.[k] != null ? String(previa.datos[k]) : null, valor: nuevos[k] != null ? String(nuevos[k]) : "", usuario: USUARIO_ACTUALIZACION }));
      if (!cambios.length && previa.orden === f.orden) { sinCambios++; continue; }
      actualizar.push({ id: previa.id, hoja: f.hoja, orden: f.orden, datos: nuevos, cambios });
    }
    const quedan = existentes.filter(f => !usadas.has(f.id));
    console.log("Movidas de bloque en el sistema (no se tocan): " + salteadas.map(f => expsIyV(f.datos).join(" / ")).join("; "));
    // Solo se reemplazan las observaciones de planilla de los N° (o filas)
    // que trae esta planilla; las demás quedan.
    const clavesObs = [...new Set(observaciones.map(o => o.clave))];
    const obsAnteriores = await prisma.observacionIyV.count({ where: { usuario: USUARIO, clave: { in: clavesObs } } });
    const obsUsuarios = await prisma.observacionIyV.count({ where: { usuario: { not: USUARIO } } });

    console.log("\nPlanilla: " + leidas.length + " filas (" + ORDEN_HOJAS_IYV.map(h => h + " " + leidas.filter(f => f.hoja === h).length).join(", ") + ")");
    console.log("  ya estaban y cambian: " + actualizar.length + " (" + actualizar.reduce((s, a) => s + a.cambios.length, 0) + " campos)");
    console.log("  ya estaban sin cambios: " + sinCambios);
    console.log("  nuevas: " + crear.length + " (" + ORDEN_HOJAS_IYV.map(h => h + " " + crear.filter(f => f.hoja === h).length).join(", ") + ")");
    console.log("Filas del cuadro que no están en la planilla (quedan como están): " + quedan.length);
    console.log("Observaciones: " + obsAnteriores + " de la planilla anterior → " + observaciones.length + " de esta; " + obsUsuarios + " cargadas en el sistema (quedan)");

    if (args.includes("--detalle")) {
      console.log("\n--- Nuevas ---");
      crear.forEach(f => console.log(" ", f.hoja, "|", expsIyV(f.datos).join(" / ") || "(sin N°)", "|", String(f.datos.objeto || f.datos.organismo || "").slice(0, 70)));
      console.log("\n--- No están en la planilla ---");
      quedan.forEach(f => console.log(" ", f.hoja, "|", expsIyV(f.datos || {}).join(" / ") || "(sin N°)", "|", String(f.datos?.objeto || "").slice(0, 60), "| creada", f.creadoEn.toISOString().slice(0, 10)));
      console.log("\n--- Cambios por campo ---");
      const porCampo = {};
      actualizar.forEach(a => a.cambios.forEach(c => { porCampo[c.campo] = (porCampo[c.campo] || 0) + 1; }));
      Object.entries(porCampo).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => console.log("  " + c + ": " + n));
      console.log("\n--- Ejemplos de cambios ---");
      actualizar.filter(a => a.cambios.length).slice(0, 8).forEach(a => {
        console.log(" ", a.hoja, expsIyV(a.datos).join(" / "));
        a.cambios.slice(0, 6).forEach(c => console.log("     " + c.campo + ": " + JSON.stringify(c.anterior)?.slice(0, 70) + " → " + JSON.stringify(c.valor).slice(0, 70)));
      });
    }
    if (!confirmar) { console.log("\nNo se cambió nada. Para hacerlo, agregá --confirmar."); return; }

    await prisma.$transaction([
      prisma.observacionIyV.deleteMany({ where: { usuario: USUARIO, clave: { in: clavesObs } } }),
      ...actualizar.map(a => prisma.filaCuadroIyV.update({
        where: { id: a.id },
        data: { orden: a.orden, datos: a.datos, movimientos: { create: a.cambios } },
        select: { id: true },
      })),
      prisma.filaCuadroIyV.createMany({ data: crear }),
      prisma.movimientoCuadroIyV.createMany({ data: crear.map(f => ({ filaId: f.id, campo: "Alta", anterior: null, valor: "Desde la planilla actualizada", usuario: USUARIO_ACTUALIZACION })) }),
      prisma.observacionIyV.createMany({ data: observaciones }),
    ], { timeout: 300000 });
    console.log("Listo: " + (await prisma.filaCuadroIyV.count()) + " filas en el cuadro.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
