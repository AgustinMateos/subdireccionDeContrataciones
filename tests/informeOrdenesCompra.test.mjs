// Informe de Órdenes de Compra. Correr con `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { esFuerzaSeguridad, esTerminadaOC } from "../lib/estadoOC.js";
import { fechaDeTexto, fechasQueFaltan, informeOrdenesCompra } from "../lib/informeOrdenesCompra.js";

const HOY = "2026-12-28";
const oc = x => ({ exp: "13-00001/2026", numeroOC: "1", objeto: "LIMPIEZA", organismo: "JUZGADO 1", numeroResol: "4600/26", fechaResol: "2026-12-18T00:00:00.000Z",
  ingresoOC: "2026-12-18T00:00:00.000Z", vtoArt44: "23/12/2026", notificacion44: "22/12/2026", vencimientoOC: "2027-01-11T00:00:00.000Z", proveedor: "ACME", montoResolucion: "$ 1", ...x });
const hojas = ordenes => informeOrdenesCompra(ordenes, HOY).map(h => h.filas.slice(1));

test("fechas escritas a mano", () => {
  assert.equal(fechaDeTexto("2-6-26"), "2026-06-02");
  assert.equal(fechaDeTexto("46093"), "2026-03-12");
  for (const t of ["23/12/226", "16-69-2026", "1-4-20269", "", null, "NO LLEVA", "3218147.3"]) assert.equal(fechaDeTexto(t), null, String(t));
});

test("todas las órdenes, de la última a la primera", () => {
  const [todas] = hojas([oc(), oc({ numeroOC: "2", proveedor: "B", estado: "CANCELADA", notificacion44: "NO LLEVA" })]);
  assert.deepEqual(todas, [
    ["13-00001/2026", 2, "LIMPIEZA", "4600/26 - 18/12/2026", "No", "23/12/2026", "Cancelada"],
    ["13-00001/2026", 1, "LIMPIEZA", "4600/26 - 18/12/2026", "Sí", "23/12/2026", "11/01/2027"],
  ]);
});

test("pendientes: situación y qué falta", () => {
  const una = x => hojas([oc(x)])[1].map(f => f.slice(8))[0];
  assert.deepEqual(una({}), ["Pendiente", "Falta control, firma y notificación de la OC"]);
  assert.deepEqual(una({ notificacion44: null }), ["Pendiente", "Falta control, firma y notificación de la OC; Art. 44 sin fecha de notificación"]);
  assert.deepEqual(una({ controlada: "x" }), ["Pendiente", "Falta firma y notificación de la OC (ya controlada)"]);
  assert.deepEqual(una({ firmaSol: "x", vencimientoOC: "2026-12-01" }), ["A verificar", "Falta notificar la OC"]);
  assert.deepEqual(una({ estado: "COMPLETO" }), ["A verificar", "Figura COMPLETO, pero sin fecha de notificación de la OC"]);
  assert.equal(una({ notificada: "24/12/2026" }), undefined);
  assert.equal(una({ estado: "CANCELADA" }), undefined);
});

test("a revisar", () => {
  const de = x => hojas([oc(x)])[2].map(f => f[4]);
  assert.deepEqual(de({}), []);
  assert.deepEqual(de({ notificacion44: "23/12/2027" }), ["Fecha de notificación dudosa: 23/12/2027"]);
  assert.deepEqual(de({ notificacion44: "SI" }), []);
  assert.deepEqual(de({ notificacion44: "3218147.3" }), ["Hay un importe en lugar de una fecha: 3218147.3"]);
  assert.deepEqual(de({ vencimientoOC: "2016-12-23" }), ["Vencimiento de la OC anterior al del Art. 44"]);
  assert.deepEqual(de({ vtoArt44: "23/12/2025" }), ["Vencimiento Art. 44 muy alejado de la resolución o anterior a ella"]);
  assert.deepEqual(de({ numeroResol: "4600/25" }), ["El año del N° de resolución no coincide con el de la fecha"]);
  // Una fecha de resolución equivocada avisa una sola vez.
  assert.deepEqual(de({ fechaResol: "2006-12-18" }), ["El año del N° de resolución no coincide con el de la fecha"]);
  assert.deepEqual(de({ vtoArt44: "NO LLEVA", notificacion44: "NO LLEVA" }), []);
  assert.deepEqual(hojas([oc(), oc({ numeroOC: "2" })])[2].map(f => f[4]), [1, 2].map(n => "Mismo expediente, resolución, proveedor y monto que la OC " + n + ": posible duplicado"));
});

test("las de las fuerzas no vencen ni llevan art. 44; con la OC notificada no están pendientes", () => {
  for (const x of [{ proveedor: "POLICIA FEDERAL ARGENTINA" }, { proveedor: "Policía de la Ciudad" }, { proveedor: "GENDARMERIA NACIONAL ARGENTINA" },
    { proveedor: "PREFECTURA NAVAL ARGENTINA" }, { proveedor: null, objeto: "POLLILCIA ADICIONAL" }]) assert.equal(esFuerzaSeguridad(x), true, JSON.stringify(x));
  for (const x of [{ proveedor: "AIRES SEGURIDAD SRL", objeto: "LIMPIEZA" }, { proveedor: "ACME", objeto: "TRABAJOS EN EDIFICIO DE LA POLICIA" },
    { proveedor: null, objeto: "SISTEMA DE CAMARAS DE SEGURIDAD" }]) assert.equal(esFuerzaSeguridad(x), false, JSON.stringify(x));

  const pfa = { proveedor: "POLICIA FEDERAL ARGENTINA", notificacion44: null, vencimientoOC: "2026-12-20", vtoArt44: null };
  const [todas, pendientes, revisar] = hojas([oc(pfa)]);
  assert.deepEqual(todas[0].slice(4), ["No lleva", "No lleva", "No vence"]);
  assert.deepEqual(pendientes[0].slice(8), ["Pendiente", "Falta control, firma y notificación de la OC"]);
  assert.deepEqual(revisar, []);
  assert.equal(esTerminadaOC({ notificada: "06/10/2026" }), true);
  assert.equal(esTerminadaOC({ notificada: "06/10/2026", estado: "CANCELADA" }), false);
  assert.equal(esTerminadaOC({ notificada: null, estado: "EN TRAMITE" }), false);
});

test("qué fechas le faltan a una OC en trámite", () => {
  const falta = x => { const f = fechasQueFaltan(oc(x)); return [f.notificacion44, f.vencimientoOC]; };
  assert.deepEqual(falta({}), [false, false]);
  assert.deepEqual(falta({ notificacion44: null }), [true, false]);
  assert.deepEqual(falta({ vencimientoOC: null }), [false, true]);
  const nada = { notificacion44: null, vencimientoOC: null };
  assert.deepEqual(falta(nada), [true, true]);
  // Las que no se notifican, las terminadas y las canceladas, no.
  for (const x of [{ proveedor: "POLICIA FEDERAL ARGENTINA" }, { vtoArt44: "NO LLEVA" }, { notificacion44: "NO LLEVA" }, { notificada: "28/12/2026" }, { estado: "CANCELADA" }]) {
    assert.deepEqual(falta({ ...nada, ...x }), [false, false], JSON.stringify(x));
  }
});
