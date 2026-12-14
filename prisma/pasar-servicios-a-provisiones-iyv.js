// Cuadro de Informática y Varios: pasa a Provisiones los servicios de Varios
// de AM que no son de los que se renuevan (los que quedan en Servicios son
// los de QUEDAN_EN_SERVICIOS; el resto son por un período determinado: PFA
// por trimestre o adicional, Prefectura, Policía de la Ciudad...).
// Sin --confirmar solo muestra qué haría.
//   node --experimental-detect-module prisma/pasar-servicios-a-provisiones-iyv.js [--confirmar]
//
// - Entran las filas de Servicios que no son de Informática y son de AM (o
//   de Varios sin agente), salvo las que tienen un N° de QUEDAN_EN_SERVICIOS.
// - Las que tienen algo en continuidad o renovación NO se pasan (se
//   listan): Provisiones no tiene esos bloques.
// - Pasa el vigente a las claves de Provisiones (organismo → destinatario,
//   contratación → encuadre, N° de OC → OC, estado de convocatoria → etapa,
//   prórroga (meses) → prórroga). Lo que Provisiones no tiene (grupo,
//   caratular renovación / prórroga) queda como observación.
// - Si en Provisiones ya hay una fila con el mismo N°, se une a esa: se
//   completan solo sus campos vacíos, se le pasa el historial y la fila de
//   Servicios se borra. Si no, la fila cambia de solapa (mismo id e
//   historial). Las observaciones van por N° de expediente: siguen solas.
// - El título de presupuesto asignado a mano ("<fila>:vigente") pasa a
//   "<fila>:provision".
// Todo en una transacción: si algo falla, no cambia nada.

const { PrismaClient } = require("@prisma/client");

const USUARIO = "Reorganización del cuadro";

// Los servicios de Varios de AM que quedan en Servicios (N° del vigente).
const QUEDAN_EN_SERVICIOS = [
  "13-10418/2025", "13-11720/2025", "13-03689/2026", "13-04979/2026", "13-08416/2026", "13-10421/2025",
  "13-10426/2025", "13-10427/2025", "13-10428/2025", "13-04409/2026", "13-14084/2024", "13-05822/2025",
  "13-05833/2025", "13-03808/2025", "13-02916/2026", "13-15047/2025", "13-08415/2026", "10-06466/2026",
  "13-11072/2025", "13-11537/2025", "13-06166/2025", "15-17125/2025", "13-05403/2025", "13-06503/2025",
];

// Vigente de Servicios → Provisiones.
const A_PROVISION = {
  tipoServicio: "tipoServicio", agente: "agente", fuero: "fuero", organismo: "destinatario", domicilio: "domicilio",
  objeto: "objeto", partida: "partida", exp: "exp", caf: "caf", montoPesos: "montoPesos", montoUsd: "montoUsd",
  contratacion: "encuadre", ordenCompra: "oc", resolAut: "resolAut", resolAdj: "resolAdj", apertura: "apertura",
  inicio: "inicio", vencimiento: "vencimiento", adjudicatario: "adjudicatario", prorrogaMeses: "prorroga",
  ultimoMov: "ultimoMov", sector: "sector", estadoConvocatoria: "etapa", resolucion: "resolucion",
  frenadoDonde: "frenadoDonde", frenadoDesde: "frenadoDesde", observaciones: "observaciones",
};
const SIN_LUGAR = { grupo: "Grupo (código)", caratularRenovacion: "Caratular renovación", caratularProrroga: "Caratular prórroga" };

async function main() {
  const confirmar = process.argv.includes("--confirmar");
  const { datosFilaIyV, clavesBloqueIyV, expsIyV, claveFilaObsIyV, etiquetaCampoIyV } = await import("../lib/cuadroIyV.js");
  const { normalizarExp } = await import("../lib/numeroExpediente.js");
  const quedan = new Set(QUEDAN_EN_SERVICIOS.map(normalizarExp));
  const expsDe = d => expsIyV(d || {}).flatMap(e => String(e).split(/\/\/+|\by\b/)).map(normalizarExp).filter(e => /\d/.test(e));
  // Un número negativo ("-46366": una fecha mal leída de la planilla) cuenta como vacío.
  const lleno = (d, k) => !/^(-\d+)?$/.test(String(d?.[k] ?? "").trim());

  const prisma = new PrismaClient();
  try {
    const url = new URL(process.env.DATABASE_URL);
    console.log("Base:", url.hostname + url.pathname);

    const servicios = await prisma.filaCuadroIyV.findMany({ where: { hoja: "servicios" }, orderBy: { orden: "asc" } });
    const provisiones = await prisma.filaCuadroIyV.findMany({ where: { hoja: "provisiones" }, orderBy: { orden: "asc" } });
    const esDeAM = d => d.tipoServicio !== "Informatica" && (d.agente === "AM" || (!d.agente && d.tipoServicio === "Varios"));

    const SIN_LUGAR_FILA = new Map();
    const quedanVistos = new Set();
    const conOtrosBloques = [];
    const pasan = [];
    for (const f of servicios) {
      const d = f.datos || {};
      if (!esDeAM(d)) continue;
      const exps = expsDe(d);
      if (exps.some(e => quedan.has(e))) { exps.forEach(e => quedanVistos.add(e)); continue; }
      const hay = b => clavesBloqueIyV(b).some(k => lleno(d, k));
      // Solo la renovación cargada (el vigente vacío): ese es el expediente.
      if (!hay("vigente") && !hay("continuidad") && hay("renovacion")) {
        const ren = Object.keys(d).filter(k => /^r[A-Z]/.test(k));
        for (const k of ren) {
          const v = k.charAt(1).toLowerCase() + k.slice(2);
          if (A_PROVISION[v]) d[v] = d[k];
          else if (lleno(d, k)) SIN_LUGAR_FILA.set(f.id, [...(SIN_LUGAR_FILA.get(f.id) || []), etiquetaCampoIyV("servicios", k) + ": " + d[k]]);
          delete d[k];
        }
        f.desdeRenovacion = true;
      }
      if (hay("continuidad") || hay("renovacion")) { conOtrosBloques.push(f); continue; }
      const nuevos = {};
      for (const [de, a] of Object.entries(A_PROVISION)) if (lleno(d, de)) nuevos[a] = d[de];
      const notas = Object.entries(SIN_LUGAR).filter(([k]) => lleno(d, k)).map(([k, l]) => l + ": " + d[k]).concat(SIN_LUGAR_FILA.get(f.id) || []);
      const exp = d.exp ? normalizarExp(d.exp) : "";
      const destino = exp ? provisiones.find(p => p.datos?.exp && normalizarExp(p.datos.exp) === exp) : null;
      pasan.push({ f, datos: datosFilaIyV("provisiones", nuevos), notas, destino });
    }

    const faltan = [...quedan].filter(e => !quedanVistos.has(e));
    const desc = (d, f) => (d.exp || "(sin N°)") + (f?.desdeRenovacion ? " (estaba en Renovación)" : "") + " · " + String(d.objeto || "").slice(0, 50) + (d.agente ? "" : " · sin agente");
    console.log("\nQuedan en Servicios:", quedanVistos.size, "N°" + (faltan.length ? " (no se encontraron en Servicios: " + faltan.join(", ") + ")" : ""));
    console.log("\nPasan a Provisiones (" + pasan.filter(p => !p.destino).length + "):");
    for (const p of pasan.filter(p => !p.destino)) console.log("  -", desc(p.f.datos, p.f));
    console.log("\nYa estaban en Provisiones: se unen y se saca la de Servicios (" + pasan.filter(p => p.destino).length + "):");
    for (const p of pasan.filter(p => p.destino)) {
      const completa = Object.keys(p.datos).filter(k => !lleno(p.destino.datos, k));
      console.log("  -", desc(p.f.datos, p.f), completa.length ? "→ completa: " + completa.join(", ") : "→ no le agrega nada");
    }
    if (conOtrosBloques.length) {
      console.log("\nNO se pasan, tienen continuidad o renovación cargada (" + conOtrosBloques.length + "):");
      for (const f of conOtrosBloques) console.log("  -", desc(f.datos), "· renovación:", f.datos.rExp || "-", "· continuidad:", f.datos.cExp || "-");
    }

    if (!confirmar) { console.log("\nNo se cambió nada. Para hacerlo: --confirmar"); return; }

    let orden = Math.max(-1, ...provisiones.map(p => p.orden)) + 1;
    await prisma.$transaction(async tx => {
      for (const { f, datos, notas, destino } of pasan) {
        const exp = datos.exp || "sin N°";
        const tituloViejo = await tx.tituloPresupuesto.findMany({ where: { cuadro: "iyv", clave: f.id + ":vigente" } });
        if (destino) {
          const completos = { ...destino.datos };
          for (const [k, v] of Object.entries(datos)) if (!lleno(completos, k)) completos[k] = v;
          await tx.movimientoCuadroIyV.updateMany({ where: { filaId: f.id }, data: { filaId: destino.id } });
          await tx.observacionIyV.updateMany({ where: { clave: { startsWith: claveFilaObsIyV(f.id, "") } }, data: { clave: claveFilaObsIyV(destino.id, "observaciones") } });
          for (const t of tituloViejo) {
            const ya = await tx.tituloPresupuesto.findFirst({ where: { cuadro: "iyv", anio: t.anio, clave: destino.id + ":provision" } });
            if (ya) await tx.tituloPresupuesto.delete({ where: { id: t.id } });
            else await tx.tituloPresupuesto.update({ where: { id: t.id }, data: { clave: destino.id + ":provision" } });
          }
          await tx.filaCuadroIyV.update({
            where: { id: destino.id },
            data: { datos: completos, movimientos: { create: [{ campo: "Pasó de Servicios a Provisiones", anterior: null, valor: exp + " (se unió con la que ya estaba)", usuario: USUARIO }] } },
          });
          await tx.filaCuadroIyV.delete({ where: { id: f.id } });
          if (notas.length) await tx.observacionIyV.create({ data: { clave: datos.exp ? normalizarExp(datos.exp) : claveFilaObsIyV(destino.id, "observaciones"), texto: notas.join("\n"), usuario: USUARIO } });
        } else {
          await tx.filaCuadroIyV.update({
            where: { id: f.id },
            data: { hoja: "provisiones", orden: orden++, datos, movimientos: { create: [{ campo: "Pasó de Servicios a Provisiones", anterior: null, valor: exp, usuario: USUARIO }] } },
          });
          // Sin N°, las observaciones de los otros bloques quedan en la de la fila.
          await tx.observacionIyV.updateMany({ where: { clave: { in: ["cObservaciones", "rObservaciones"].map(k => claveFilaObsIyV(f.id, k)) } }, data: { clave: claveFilaObsIyV(f.id, "observaciones") } });
          for (const t of tituloViejo) await tx.tituloPresupuesto.update({ where: { id: t.id }, data: { clave: f.id + ":provision" } });
          if (notas.length) await tx.observacionIyV.create({ data: { clave: datos.exp ? normalizarExp(datos.exp) : claveFilaObsIyV(f.id, "observaciones"), texto: notas.join("\n"), usuario: USUARIO } });
        }
      }
    }, { timeout: 120000 });
    console.log("\nListo.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
