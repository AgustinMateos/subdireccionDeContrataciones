// Estado de una orden de compra (sin dependencias, para poder probarlo con node).

// Terminada: estado COMPLETO / COMPLETA (en la planilla también aparece
// "CMPLETO").
export function esCompleta(e) {
  return /^C\w*M?PLET/i.test(String(e.estado || "").trim());
}

export function esCancelada(e) {
  return /^CANCEL/i.test(String(e.estado || "").trim());
}
