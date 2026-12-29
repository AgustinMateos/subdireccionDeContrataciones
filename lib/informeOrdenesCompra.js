// Informe de Órdenes de Compra (botón "Informe" del panel): tres hojas,
// todas las OC, las pendientes con lo que les falta, y los datos a revisar.
// Mismo formato que "Informe Ordenes de Compra 2026.xlsx". Sin Excel ni
// base: arma las filas, para poder probarlo con node.
import { esFechaISO } from "./diasHabiles.js";
import { numeroOCEntero } from "./numeroOC.js";
import { esCancelada, esCompleta, esFuerzaSeguridad, esNotificadaOC, esTerminadaOC, noLleva44 } from "./estadoOC.js";

const COLUMNAS = [
  "Nro de Expediente", "Nro de Orden de Compra", "Objeto", "Resolución + Fecha", "Notificación Art. 44",
  "Fecha de Vencimiento Art. 44", "Fecha de Vencimiento de la Orden de Compra",
];
// A más días que estos entre dos fechas del trámite, se avisa.
const DIAS_LEJOS = 60;
// El art. 44 vence a los 3 días hábiles: mucho más que eso es dudoso.
const DIAS_LEJOS_44 = 20;

const txt = v => String(v ?? "").trim();
const isoDe = f => (f instanceof Date ? f.toISOString() : txt(f)).slice(0, 10);
const dma = iso => iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const noLleva = v => /^NO\b/i.test(txt(v));

// Fecha escrita a mano ("23/12/2026", "2-6-26") como "aaaa-mm-dd", o null.
// También el número de serie con que Excel guarda una fecha ("46093").
export function fechaDeTexto(v) {
  const t = txt(v);
  if (/^\d{5}$/.test(t) && Number(t) > 40000 && Number(t) < 60000) {
    return new Date(Date.UTC(1899, 11, 30) + Number(t) * 86400000).toISOString().slice(0, 10);
  }
  const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/);
  if (!m) return null;
  const iso = (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  return esFechaISO(iso) ? iso : null;
}

const esImporte = v => /^\$|^\d+([.,]\d+)*$/.test(txt(v)) && !fechaDeTexto(v);

// Notificada del art. 44: tiene algo cargado que no sea "NO LLEVA" ni un
// importe puesto en la columna equivocada.
export const notificada44 = o => !!txt(o.notificacion44) && !noLleva(o.notificacion44) && !esImporte(o.notificacion44);

// Qué fechas le faltan a una OC en trámite: la notificación del art. 44 o
// el vencimiento de la OC. Ninguna si no lleva art. 44 (las fuerzas, "NO
// LLEVA") o si ya está terminada o cancelada.
export function fechasQueFaltan(o) {
  if (esTerminadaOC(o) || esCancelada(o) || noLleva44(o) || noLleva(o.notificacion44)) return { notificacion44: false, vencimientoOC: false };
  return { notificacion44: !notificada44(o), vencimientoOC: !isoDe(o.vencimientoOC) };
}

const textoFecha = v => { const iso = fechaDeTexto(v); return iso ? dma(iso) : txt(v) || "Sin fecha"; };
const vencimiento = o => (isoDe(o.vencimientoOC) ? dma(isoDe(o.vencimientoOC)) : "Sin fecha");
const resolucion = o => (txt(o.numeroResol) || "sin número") + " - " + (isoDe(o.fechaResol) ? dma(isoDe(o.fechaResol)) : "sin fecha");
const numero = o => numeroOCEntero(o.numeroOC) ?? (txt(o.numeroOC) || "Sin número");

const filaOC = o => [
  o.exp, numero(o), txt(o.objeto), resolucion(o),
  esFuerzaSeguridad(o) ? "No lleva" : notificada44(o) ? "Sí" : "No",
  esFuerzaSeguridad(o) ? "No lleva" : textoFecha(o.vtoArt44),
  esCancelada(o) ? "Cancelada" : esFuerzaSeguridad(o) ? "No vence" : vencimiento(o),
];

// Mismo expediente, resolución, proveedor y monto: { clave: [órdenes] }.
function agruparIguales(ordenes) {
  const grupos = new Map();
  for (const o of ordenes) {
    const partes = [o.exp, o.numeroResol, o.proveedor, o.montoResolucion].map(v => txt(v).toUpperCase());
    if (esCancelada(o) || partes.some(p => !p)) continue;
    const clave = partes.join("|");
    grupos.set(clave, [...(grupos.get(clave) || []), o]);
  }
  const iguales = new Map();
  for (const grupo of grupos.values()) {
    if (grupo.length > 1) for (const o of grupo) iguales.set(o, grupo.filter(x => x !== o));
  }
  return iguales;
}

// Sigue pendiente mientras no se notificó la OC (aunque figure COMPLETO).
const pendiente = o => !esCancelada(o) && !esNotificadaOC(o);

function queFalta(o, iguales) {
  let t;
  if (esCompleta(o)) t = "Figura COMPLETO, pero sin fecha de notificación de la OC";
  else if (txt(o.firmaSol)) t = "Falta notificar la OC";
  else if (txt(o.controlada)) t = "Falta firma y notificación de la OC (ya controlada)";
  else t = "Falta control, firma y notificación de la OC";
  if (!esCompleta(o) && !notificada44(o) && !noLleva(o.notificacion44) && !noLleva44(o)) t += "; Art. 44 sin fecha de notificación";
  if (!txt(o.proveedor)) t += ". Tampoco tiene proveedor cargado";
  const hecha = (iguales.get(o) || []).find(x => txt(x.notificada));
  if (hecha) t += ". Posible duplicado de la OC " + numero(hecha) + ", que ya fue notificada";
  return t;
}

// "A verificar": figura completa, la OC ya venció o, sin vencimiento, la
// resolución es vieja: puede que esté hecha y falte cargarla.
function situacion(o, hoy) {
  const vto = esFuerzaSeguridad(o) ? "" : isoDe(o.vencimientoOC), resol = isoDe(o.fechaResol);
  const vieja = vto ? vto < hoy : !!resol && diasEntre(resol, hoy) > DIAS_LEJOS;
  return esCompleta(o) || vieja ? "A verificar" : "Pendiente";
}

// Lo dudoso de una orden: [columna, valor en el informe, qué revisar].
function revisar(o, { hoy, iguales, repetidos }) {
  const r = [];
  const [, oc, objeto, resol, notif, vto44, vtoOC] = filaOC(o);
  const fResol = isoDe(o.fechaResol), fIngreso = isoDe(o.ingresoOC), fOC = isoDe(o.vencimientoOC);
  const f44 = fechaDeTexto(o.vtoArt44), fNotif = fechaDeTexto(o.notificacion44);

  if (!/^\d{2}-\d{5}\/\d{4}$/.test(txt(o.exp))) r.push([COLUMNAS[0], o.exp, "Formato de expediente irregular"]);

  if (numeroOCEntero(o.numeroOC) == null) r.push([COLUMNAS[1], oc, "Falta el N° de OC o no es un número"]);
  else if (repetidos.has(oc)) r.push([COLUMNAS[1], oc, "Hay más de una orden con este N° de OC"]);
  if (iguales.has(o)) r.push([COLUMNAS[1], oc, "Mismo expediente, resolución, proveedor y monto que la OC " + iguales.get(o).map(numero).join(", ") + ": posible duplicado"]);

  if (/^(SEDE D|INTEGRANTES? D|DEPENDIENTES? D|TRIBUNAL|JUZGADO|C[AÁ]MARA (FED|NAC)|EDIFICIO SITO)/i.test(objeto)) {
    r.push([COLUMNAS[2], objeto, "Parece un organismo: puede estar cruzado con Organismo, que dice \"" + txt(o.organismo) + "\""]);
  }

  const anioResol = txt(o.numeroResol).match(/\/(\d{4}|\d{2})$/)?.[1].slice(-2);
  if (!/^\d/.test(txt(o.numeroResol))) r.push([COLUMNAS[3], resol, "Falta el N° de resolución o no es un número"]);
  if (!fResol) r.push([COLUMNAS[3], resol, "Falta la fecha de resolución"]);
  else {
    if (anioResol && anioResol !== fResol.slice(2, 4)) r.push([COLUMNAS[3], resol, "El año del N° de resolución no coincide con el de la fecha"]);
    if (f44 && fResol > f44 && diasEntre(f44, fResol) <= DIAS_LEJOS) r.push([COLUMNAS[3], resol, "Fecha de resolución posterior al vencimiento Art. 44 (¿día y mes invertidos?)"]);
    else if (fIngreso && fResol > fIngreso) r.push([COLUMNAS[3], resol, "Fecha de resolución posterior al ingreso a OC (" + dma(fIngreso) + ")"]);
  }

  // Las de las fuerzas no llevan art. 44 ni vencen: no hay más que mirar.
  if (esFuerzaSeguridad(o)) return r.map(fila => [oc, o.exp, ...fila]);

  // Si la fecha de resolución ya es dudosa, no se comparan las demás con
  // ella: avisarían todas por el mismo error.
  const fBase = r.some(([columna]) => columna === COLUMNAS[3]) ? "" : fResol;

  if (txt(o.notificacion44) && !noLleva(o.notificacion44)) {
    if (esImporte(o.notificacion44)) r.push([COLUMNAS[4], notif, "Hay un importe en lugar de una fecha: " + txt(o.notificacion44)]);
    // Un "SI" a secas se notificó: no es dudoso, solo falta el día.
    else if (!fNotif && !/^S[IÍ]$/i.test(txt(o.notificacion44))) r.push([COLUMNAS[4], notif, "Tomado como Sí; lo cargado dice \"" + txt(o.notificacion44) + "\""]);
    else if (fNotif && (fNotif > hoy || (fBase && (fNotif < fBase || diasEntre(fBase, fNotif) > DIAS_LEJOS)))) {
      r.push([COLUMNAS[4], notif, "Fecha de notificación dudosa: " + dma(fNotif)]);
    }
  }

  if (!txt(o.vtoArt44)) r.push([COLUMNAS[5], vto44, "Vencimiento Art. 44 vacío"]);
  else if (!f44 && !noLleva(o.vtoArt44)) r.push([COLUMNAS[5], vto44, "No es una fecha válida: \"" + txt(o.vtoArt44) + "\""]);
  else if (f44 && fBase && (diasEntre(fBase, f44) > DIAS_LEJOS_44 || diasEntre(f44, fBase) > DIAS_LEJOS)) {
    r.push([COLUMNAS[5], vto44, "Vencimiento Art. 44 muy alejado de la resolución o anterior a ella"]);
  }

  if (fOC && !esCancelada(o)) {
    if (f44 && fOC < f44) r.push([COLUMNAS[6], vtoOC, "Vencimiento de la OC anterior al del Art. 44"]);
    else if (fBase && diasEntre(fBase, fOC) > DIAS_LEJOS) r.push([COLUMNAS[6], vtoOC, "Vencimiento de la OC a más de " + DIAS_LEJOS + " días de la resolución"]);
  }
  return r.map(fila => [oc, o.exp, ...fila]);
}

// Las tres hojas, de la última OC a la primera: [{ nombre, anchos, filas }]
// (la primera fila, los títulos). `hoy`: "aaaa-mm-dd".
export function informeOrdenesCompra(ordenes, hoy) {
  const lista = [...ordenes].sort((a, b) => (numeroOCEntero(b.numeroOC) ?? -1) - (numeroOCEntero(a.numeroOC) ?? -1));
  const iguales = agruparIguales(lista);
  const vistos = new Set(), repetidos = new Set();
  for (const o of lista) { const n = numero(o); if (vistos.has(n)) repetidos.add(n); vistos.add(n); }
  return [
    { nombre: "Órdenes de compra", anchos: [18, 12, 49, 26, 13, 16, 19], filas: [COLUMNAS, ...lista.map(filaOC)] },
    { nombre: "OC pendientes", anchos: [18, 12, 33, 26, 13, 16, 19, 33, 12, 70], filas: [
      [...COLUMNAS, "Proveedor", "Situación", "Qué falta"],
      ...lista.filter(pendiente).map(o => [...filaOC(o), txt(o.proveedor) || "Sin dato", situacion(o, hoy), queFalta(o, iguales)]),
    ] },
    { nombre: "A revisar", anchos: [9, 18, 36, 29, 80], filas: [
      ["Nro de OC", "Nro de Expediente", "Columna", "Valor en el informe", "Qué revisar"],
      ...lista.flatMap(o => revisar(o, { hoy, iguales, repetidos })),
    ] },
  ];
}
