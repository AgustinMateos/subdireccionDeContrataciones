// Órdenes de Compra: actualiza el sistema con el libro completo del
// departamento ("Ordenes de Compra 2026_.xls", hoja "OC AÑO 2026").
// Sin --confirmar solo muestra qué haría.
//   node --experimental-detect-module prisma/actualizar-ordenes-compra-planilla.js libro.xls [--confirmar] [--borrar-sobrantes]
//
// - Por N° de OC: lo que trae la planilla pisa lo del sistema; una celda
//   vacía no borra nada. Quedan el historial y lo que la planilla no tiene
//   (quién lo tiene, prioridad, código de proveedor).
// - Lo que puso actualizar-ordenes-compra-informe.js a falta de datos ("SI",
//   "SI (según informe)" y su COMPLETO) pasa a lo de la planilla, aunque
//   esté vacío.
// - Errores de la planilla ya corregidos en el sistema no vuelven: ver
//   `sinErrores`. Se listan.
// - Mismo N° con otro expediente y otra resolución: se borra la del sistema
//   y se crea la de la planilla. Las que faltan se crean.
// - Las del sistema que no están en la planilla se listan; se borran solo
//   con --borrar-sobrantes.
// Antes de escribir guarda todo en .backups/. Va en una transacción: si algo
// falla, no cambia nada.

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { PrismaClient } = require("@prisma/client");
const { COLUMNAS_TEXTO, COLUMNAS_FECHA, leerPlanilla } = require("./cargar-ordenes-compra.js");

const USUARIO = "Planilla de Órdenes de Compra";
const CAMPOS = [...COLUMNAS_TEXTO, ...COLUMNAS_FECHA].filter(k => k !== "numeroOC");
const txt = v => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim());
const esFecha = v => /^\d{2}\/\d{2}\/\d{4}$/.test(txt(v));

// La fila de la planilla sin los errores que el sistema (`a`) ya tiene
// corregidos. Anota en `conserva` cada dato que no se pisa.
function sinErrores(o, a, normalizarExp, conserva) {
  const r = { ...o };
  const queda = (k, motivo) => { if (txt(r[k]) !== txt(a[k])) conserva.push("OC " + o.numeroOC + " " + k + ": queda \"" + txt(a[k]) + "\" (planilla: \"" + txt(r[k]) + "\", " + motivo + ")"); r[k] = a[k]; };
  if (normalizarExp(r.exp) !== normalizarExp(a.exp)) queda("exp", "misma resolución");
  else r.exp = a.exp;
  // Objeto y organismo cruzados.
  if (txt(r.organismo) && txt(r.organismo) === txt(a.objeto) && txt(r.objeto) !== txt(a.objeto)) {
    conserva.push("OC " + o.numeroOC + " objeto y organismo: cruzados en la planilla");
    [r.objeto, r.organismo] = [r.organismo, r.objeto];
  }
  // Mismo día y mes, pero el año no es el del N° de resolución.
  const anio = txt(a.numeroResol).match(/\/(\d{4}|\d{2})$/)?.[1].slice(-2);
  const [fp, fs_] = [txt(r.fechaResol), txt(a.fechaResol)];
  if (fp && fs_ && fp !== fs_ && fp.slice(4) === fs_.slice(4) && fs_.slice(2, 4) === anio) queda("fechaResol", "año equivocado");
  if (txt(r.numeroResol) && !/\//.test(r.numeroResol) && /\//.test(txt(a.numeroResol))) queda("numeroResol", "sin barra");
  if (txt(r.vtoArt44) && !esFecha(r.vtoArt44) && !/^NO\b/i.test(r.vtoArt44) && esFecha(a.vtoArt44)) queda("vtoArt44", "fecha mal escrita");
  // Una observación escrita en el sistema no se pierde.
  const [op, os] = [txt(r.observaciones), txt(a.observaciones)];
  if (op && os && op !== os) r.observaciones = op.includes(os) ? op : os.includes(op) ? os : os + " · " + op;
  return r;
}

async function main() {
  const archivo = process.argv.slice(2).find(x => !x.startsWith("--"));
  if (!archivo) throw new Error("Falta el archivo de la planilla");
  const confirmar = process.argv.includes("--confirmar");
  const borrarSobrantes = process.argv.includes("--borrar-sobrantes");
  const { normalizarExp } = await import("../lib/numeroExpediente.js");

  const { ordenes: planilla, hoja } = leerPlanilla(archivo);
  if (planilla.some(o => !/^\d+$/.test(o.numeroOC || ""))) throw new Error("La planilla tiene filas sin N° de OC");
  if (new Set(planilla.map(o => o.numeroOC)).size !== planilla.length) throw new Error("La planilla tiene N° de OC repetidos");

  const prisma = new PrismaClient();
  try {
    const url = new URL(process.env.DATABASE_URL);
    console.log("Base:", url.hostname + url.pathname);
    const sistema = await prisma.ordenCompra.findMany({ include: { movimientos: true } });
    const porNumero = new Map();
    for (const o of sistema) porNumero.set(txt(o.numeroOC), [...(porNumero.get(txt(o.numeroOC)) || []), o]);

    const crear = [], cambios = [], reemplazadas = [], conserva = [], obs = [], usadas = new Set();
    for (const o of planilla) {
      const mismas = porNumero.get(o.numeroOC) || [];
      const a = mismas.find(x => normalizarExp(x.exp) === normalizarExp(o.exp))
        || mismas.find(x => txt(o.numeroResol) && txt(x.numeroResol) === txt(o.numeroResol));
      for (const x of mismas) if (x !== a) { reemplazadas.push([x, o]); usadas.add(x.id); }
      if (!a) {
        const nueva = { id: randomUUID(), ...o, exp: normalizarExp(o.exp) };
        crear.push(nueva);
        if (nueva.observaciones) obs.push({ ordenId: nueva.id, fecha: nueva.ingresoOC || new Date(), valor: nueva.observaciones });
        continue;
      }
      usadas.add(a.id);
      const r = sinErrores(o, a, normalizarExp, conserva);
      const delInforme = /según informe/.test(txt(a.notificada));
      const provisorio = { notificacion44: txt(a.notificacion44) === "SI", notificada: delInforme, estado: delInforme && txt(a.estado) === "COMPLETO", controlada: txt(a.controlada) === "SI", firmaSol: txt(a.firmaSol) === "SI" };
      for (const k of CAMPOS) {
        if (txt(r[k]) === txt(a[k]) || (!txt(r[k]) && !provisorio[k])) continue;
        cambios.push({ a, k, v: r[k] instanceof Date ? r[k].toISOString() : txt(r[k]) || null });
        if (k === "observaciones") obs.push({ ordenId: a.id, fecha: new Date(), anterior: a.observaciones, valor: r[k] });
      }
    }
    const sobrantes = sistema.filter(o => !usadas.has(o.id));
    const nombre = o => "OC " + (txt(o.numeroOC) || "s/n") + " " + o.exp + " " + txt(o.objeto).slice(0, 40);

    console.log("Planilla (" + hoja + "):", planilla.length, "OC · Sistema:", sistema.length);
    console.log("Se crean:", crear.length, "· Se actualizan:", new Set(cambios.map(c => c.a.id)).size, "· Sin cambios:", planilla.length - crear.length - new Set(cambios.map(c => c.a.id)).size);
    for (const o of crear) console.log("  + " + nombre(o));
    const porCampo = {};
    for (const { a, k, v } of cambios) { const c = porCampo[k] = porCampo[k] || { completa: 0, pisa: 0, vacia: 0 }; c[!v ? "vacia" : txt(a[k]) ? "pisa" : "completa"]++; }
    console.log("Por campo:"); console.table(porCampo);
    console.log("Datos del sistema que cambian (sin contar los provisorios del informe):");
    for (const { a, k, v } of cambios) if (txt(a[k]) && !/^SI( \(según informe\))?$/.test(txt(a[k]))) console.log("  ~ OC " + a.numeroOC + " " + k + ": " + txt(a[k]) + " → " + (k.startsWith("fecha") ? txt(v).slice(0, 10) : v ?? "vacío"));
    console.log("Provisorios que quedan vacíos (la planilla no lo tiene):");
    for (const { a, k, v } of cambios) if (!v && k !== "estado") console.log("  - OC " + a.numeroOC + " " + k);
    console.log("Errores de la planilla que no se copian:", conserva.length);
    for (const c of conserva) console.log("  = " + c);
    console.log("Se borran por tener otro expediente:", reemplazadas.length);
    for (const [o, x] of reemplazadas) console.log("  x " + nombre(o) + " (" + o.movimientos.length + " mov.) → " + x.exp + " " + x.objeto);
    console.log("En el sistema y no en la planilla:", sobrantes.length, borrarSobrantes ? "(se borran)" : "(quedan)");
    for (const o of sobrantes) console.log("  ? " + nombre(o));

    if (!confirmar) { console.log("\nSimulación: no se cambió nada. Para aplicar, agregá --confirmar"); return; }

    const dir = path.join(__dirname, "..", ".backups");
    fs.mkdirSync(dir, { recursive: true });
    const copia = path.join(dir, "ordenes-compra-" + url.hostname.split(".")[0] + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
    fs.writeFileSync(copia, JSON.stringify(sistema), { flag: "wx" });
    console.log("Copia de seguridad:", copia);

    const borrar = [...reemplazadas.map(([o]) => o.id), ...(borrarSobrantes ? sobrantes.map(o => o.id) : [])];
    // Un UPDATE por columna (los nombres salen de CAMPOS), no uno por fila:
    // contra Neon es mucho más rápido.
    const porColumna = CAMPOS.map(k => [k, cambios.filter(c => c.k === k).map(c => ({ id: c.a.id, v: c.v }))]).filter(([, f]) => f.length);
    await prisma.$transaction([
      prisma.ordenCompra.deleteMany({ where: { id: { in: borrar } } }),
      prisma.ordenCompra.createMany({ data: crear }),
      ...porColumna.map(([k, filas]) => prisma.$executeRawUnsafe(
        `UPDATE "OrdenCompra" o SET "${k}" = x.v${COLUMNAS_FECHA.includes(k) ? "::timestamp" : ""}, "actualizadoEn" = (now() AT TIME ZONE 'UTC')
         FROM jsonb_to_recordset($1::jsonb) AS x(id text, v text) WHERE o.id = x.id`, JSON.stringify(filas))),
      prisma.movimientoOrdenCompra.createMany({ data: obs.map(m => ({ campo: "Observaciones", usuario: USUARIO, ...m })) }),
    ]);
    console.log("Listo. OC en el sistema:", await prisma.ordenCompra.count());
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => { console.error("Error:", err.message); process.exit(1); });
