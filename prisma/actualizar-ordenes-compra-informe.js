// Órdenes de Compra: deja el sistema con las OC del Excel "Informe Ordenes
// de Compra" (hojas "OC 2026" y "OC pendientes").
// Sin --confirmar solo muestra qué haría.
//   node --experimental-detect-module prisma/actualizar-ordenes-compra-informe.js informe.xlsx [--confirmar] [--borrar-sobrantes]
//
// - Misma OC y mismo expediente: se pisan objeto, resolución y vencimientos.
//   Lo que el informe no trae (organismo, montos, historial...) queda. Un
//   dato vacío o que no es una fecha en el informe no borra lo cargado.
//   Si el objeto nuevo estaba en Organismo (cruzados), se dan vuelta.
// - Mismo N° de OC y misma resolución: es la misma, con el expediente mal
//   tipeado; se corrige.
// - Mismo N° de OC y otro expediente: se borra la del sistema y se crea la
//   del informe.
// - Las que faltan se crean, solo con lo que trae el informe.
// - Las del sistema que no están en el informe se listan; se borran solo con
//   --borrar-sobrantes.
// - Las que no están en "OC pendientes" ya se notificaron: si el sistema no
//   lo tiene, quedan como notificadas y COMPLETO (sin tocar las canceladas).
// Antes de escribir guarda todo en .backups/. Va en una transacción: si algo
// falla, no cambia nada.

const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");
const { randomUUID } = require("crypto");
const { PrismaClient } = require("@prisma/client");

const NOTIFICADA = "SI (según informe)";
const txt = v => String(v ?? "").trim();
const iso = v => { const m = txt(v).match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3] + "-" + m[2] + "-" + m[1] : null; };
const aFecha = v => (iso(v) ? new Date(iso(v) + "T00:00:00.000Z") : null);
const comparable = v => (v instanceof Date ? v.toISOString().slice(0, 10) : txt(v));

function leer(archivo) {
  const wb = XLSX.readFile(archivo);
  const hoja = n => {
    if (!wb.Sheets[n]) throw new Error('El Excel no tiene la hoja "' + n + '"');
    return XLSX.utils.sheet_to_json(wb.Sheets[n], { raw: false, defval: "" });
  };
  const pendientes = new Map(hoja("OC pendientes").map(f => [txt(f["Nro de Orden de Compra"]), f]));
  return hoja("OC 2026").map(f => {
    const numeroOC = txt(f["Nro de Orden de Compra"]);
    const [, numeroResol, fechaResol] = txt(f["Resolución + Fecha"]).match(/^(.*) - (.*)$/) || [];
    const p = pendientes.get(numeroOC);
    const vto44 = txt(f["Fecha de Vencimiento Art. 44"]);
    return {
      exp: txt(f["Nro de Expediente"]), numeroOC,
      // Se pisan con lo del informe (si trae algo).
      pisa: {
        objeto: txt(f.Objeto) || null, numeroResol: txt(numeroResol) || null, fechaResol: aFecha(fechaResol),
        vtoArt44: /^sin fecha$/i.test(vto44) ? null : vto44 || null,
        vencimientoOC: aFecha(f["Fecha de Vencimiento de la Orden de Compra"]),
      },
      // Solo si en el sistema está vacío.
      completa: {
        notificacion44: f["Notificación Art. 44"] === "Sí" ? "SI" : null,
        proveedor: p && !/^sin dato$/i.test(txt(p.Proveedor)) ? txt(p.Proveedor) || null : null,
        controlada: p && /ya controlada|^Falta notificar/.test(p["Qué falta"]) ? "SI" : null,
        firmaSol: p && /^Falta notificar/.test(p["Qué falta"]) ? "SI" : null,
        notificada: p ? null : NOTIFICADA,
        estado: p && /^Figura COMPLETO/.test(p["Qué falta"]) ? "COMPLETO" : null,
      },
    };
  });
}

async function main() {
  const archivo = process.argv.slice(2).find(a => !a.startsWith("--"));
  if (!archivo) throw new Error("Falta el archivo del informe");
  const confirmar = process.argv.includes("--confirmar");
  const borrarSobrantes = process.argv.includes("--borrar-sobrantes");
  const { normalizarExp } = await import("../lib/numeroExpediente.js");
  const { esCancelada } = await import("../lib/estadoOC.js");

  const informe = leer(archivo).map(x => ({ ...x, exp: normalizarExp(x.exp) }));
  if (!informe.length || informe.some(x => !/^\d+$/.test(x.numeroOC) || !x.exp || !x.pisa.objeto)) throw new Error("El informe tiene filas sin N° de OC, expediente u objeto");
  if (new Set(informe.map(x => x.numeroOC)).size !== informe.length) throw new Error("El informe tiene N° de OC repetidos");

  const prisma = new PrismaClient();
  try {
    const url = new URL(process.env.DATABASE_URL);
    console.log("Base:", url.hostname + url.pathname);
    const sistema = await prisma.ordenCompra.findMany({ include: { movimientos: true } });
    const porNumero = new Map();
    for (const o of sistema) porNumero.set(txt(o.numeroOC), [...(porNumero.get(txt(o.numeroOC)) || []), o]);

    const crear = [], cambiar = [], reemplazadas = [], usadas = new Set();
    let iguales = 0;
    for (const x of informe) {
      const mismas = porNumero.get(x.numeroOC) || [];
      const actual = mismas.find(o => normalizarExp(o.exp) === x.exp)
        || mismas.find(o => x.pisa.numeroResol && txt(o.numeroResol) === x.pisa.numeroResol);
      for (const o of mismas) if (o !== actual) { reemplazadas.push([o, x]); usadas.add(o.id); }
      const pisa = Object.fromEntries(Object.entries(x.pisa).filter(([, v]) => v != null));
      if (!actual) {
        const completa = Object.fromEntries(Object.entries(x.completa).filter(([, v]) => v != null));
        if (completa.notificada) completa.estado = "COMPLETO";
        crear.push({ id: randomUUID(), exp: x.exp, numeroOC: x.numeroOC, ...pisa, ...completa });
        continue;
      }
      usadas.add(actual.id);
      const completa = Object.fromEntries(Object.entries(x.completa).filter(([k, v]) => v != null && !txt(actual[k])));
      if (esCancelada(actual)) { delete completa.notificada; delete completa.estado; }
      if (completa.notificada && !txt(actual.estado)) completa.estado = "COMPLETO";
      if (normalizarExp(actual.exp) !== x.exp) pisa.exp = x.exp;
      if (pisa.objeto !== txt(actual.objeto) && pisa.objeto === txt(actual.organismo)) pisa.organismo = txt(actual.objeto);
      const data = Object.fromEntries(Object.entries({ ...pisa, ...completa }).filter(([k, v]) => comparable(v) !== comparable(actual[k])));
      if (Object.keys(data).length) cambiar.push([actual, data]); else iguales++;
    }
    const sobrantes = sistema.filter(o => !usadas.has(o.id));
    const nombre = o => "OC " + (txt(o.numeroOC) || "s/n") + " " + o.exp + " " + txt(o.objeto).slice(0, 40);

    console.log("Informe:", informe.length, "OC · Sistema:", sistema.length);
    console.log("Sin cambios:", iguales, "· Se actualizan:", cambiar.length, "· Se crean:", crear.length, "(notificadas:", crear.filter(c => c.notificada).length + ")");
    const campos = {};
    for (const [, d] of cambiar) for (const k of Object.keys(d)) campos[k] = (campos[k] || 0) + 1;
    console.log("Campos que cambian:", campos);
    for (const [o, d] of cambiar) console.log("  ~ " + nombre(o) + ": " + Object.entries(d).map(([k, v]) => k + " " + (comparable(o[k]) || "vacío") + " → " + comparable(v)).join("; "));
    console.log("Se borran por tener otro expediente:", reemplazadas.length);
    for (const [o, x] of reemplazadas) console.log("  x " + nombre(o) + " (" + o.movimientos.length + " mov.) → " + x.exp + " " + x.pisa.objeto);
    console.log("En el sistema y no en el informe:", sobrantes.length, borrarSobrantes ? "(se borran)" : "(quedan)");
    for (const o of sobrantes) console.log("  ? " + nombre(o));

    if (!confirmar) { console.log("\nSimulación: no se cambió nada. Para aplicar, agregá --confirmar"); return; }

    const dir = path.join(__dirname, "..", ".backups");
    fs.mkdirSync(dir, { recursive: true });
    const copia = path.join(dir, "ordenes-compra-" + url.hostname.split(".")[0] + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
    fs.writeFileSync(copia, JSON.stringify(sistema), { flag: "wx" });
    console.log("Copia de seguridad:", copia);

    const borrar = [...reemplazadas.map(([o]) => o.id), ...(borrarSobrantes ? sobrantes.map(o => o.id) : [])];
    await prisma.$transaction([
      prisma.ordenCompra.deleteMany({ where: { id: { in: borrar } } }),
      prisma.ordenCompra.createMany({ data: crear }),
      ...cambiar.map(([o, data]) => prisma.ordenCompra.update({ where: { id: o.id }, data })),
    ]);
    console.log("Listo. OC en el sistema:", await prisma.ordenCompra.count());
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => { console.error("Error:", err.message); process.exit(1); });
