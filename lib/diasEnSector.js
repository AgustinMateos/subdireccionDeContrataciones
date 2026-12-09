// Días en sector de un expediente de Resoluciones y su semáforo (la
// columna "Días en sector" del panel y los gráficos de la jefa).

import { HOY } from "./constants";
import { esFinalizado, fechaISO } from "./resoluciones";

// Los días corren desde que se asignó un agente: la última vez que pasó de
// no tener agente a tenerlo (el registro "Agente" del historial). Si
// después reingresó al sector, desde el reingreso (la fecha de ingreso).
// Sin agente, no corren (null: "Sin asignar"). Los asignados antes de que
// se registrara la asignación, desde la fecha de ingreso (o el último
// movimiento) como antes. Un finalizado ya terminó: no cuenta (null).
export const sinAsignar = e => !esFinalizado(e) && !String(e.agente || "").trim();
export function fechaAsignacion(e) {
  const asignaciones = (e.movimientos || []).filter(m => m.campo === "Agente" && !m.sectorAnterior);
  return fechaISO(asignaciones[asignaciones.length - 1]?.fecha) || null;
}
// Desde qué día corren los días en el sector (ISO), o null.
export function inicioDiasEnSector(e) {
  if (esFinalizado(e) || sinAsignar(e)) return null;
  const ingreso = fechaISO(e.fechaIngreso) || fechaISO(e.fechaUltimoMov);
  const asignado = fechaAsignacion(e);
  return [ingreso, asignado].filter(Boolean).sort().pop() || null;
}
export function diasEnSector(e) {
  const f = inicioDiasEnSector(e);
  if (!f) return null;
  return Math.round((HOY - new Date(f + "T00:00:00")) / 86400000);
}

// Semáforo: hasta 10 verde, de 11 a 15 amarillo, más de 15 rojo.
export function alertaDias(dias) {
  if (dias <= 10) return "verde";
  if (dias <= 15) return "amarillo";
  return "rojo";
}
