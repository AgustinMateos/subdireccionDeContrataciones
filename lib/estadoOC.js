// Estado de una orden de compra (sin dependencias, para poder probarlo con node).

// Terminada: estado COMPLETO / COMPLETA (en la planilla también aparece
// "CMPLETO").
export function esCompleta(e) {
  return /^C\w*M?PLET/i.test(String(e.estado || "").trim());
}

export function esCancelada(e) {
  return /^CANCEL/i.test(String(e.estado || "").trim());
}

// La OC ya se notificó: tiene la fecha (o lo que hayan anotado) cargada.
export function esNotificadaOC(e) {
  const t = String(e.notificada ?? "").trim();
  return !!t && !/^NO\b/i.test(t);
}

// Terminada: completa o con la OC notificada, aunque nadie le haya puesto
// COMPLETO. Ya no está pendiente.
export function esTerminadaOC(e) {
  return !esCancelada(e) && (esCompleta(e) || esNotificadaOC(e));
}

// Servicio de una fuerza (Policía Federal, Gendarmería, Prefectura, Policía
// de la Ciudad): la OC no vence y no se notifica el art. 44. Manda el
// proveedor ("SISTEMA DE CAMARAS DE SEGURIDAD" o una obra en un edificio de
// la Policía no lo son); si no está cargado, el objeto.
const FUERZA = /\bPOL\w*CIA\b|GENDARMER|PREFECTURA|\b(PFA|GNA|PNA|PCABA)\b/i;
export function esFuerzaSeguridad(e) {
  const t = String(e.proveedor ?? "").trim() || String(e.objeto ?? "");
  return FUERZA.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}

// No lleva art. 44: es de una fuerza, o lo anotaron ("NO LLEVA", "NO TIENE").
export function noLleva44(e) {
  return esFuerzaSeguridad(e) || /^NO\b/i.test(String(e.vtoArt44 ?? "").trim());
}
