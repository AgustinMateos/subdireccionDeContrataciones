// Asignación de agentes de Resoluciones: solo a los activos. Correr con `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { agentePermitido, normalizarSiglaAgente, puedeAsignar, soloCamposDeJefa } from "../lib/resoluciones.js";

const ACTIVOS = ["LRB", "MLA", "JC", "SR", "AUG"];

test("se puede asignar a un activo o dejar sin asignar", () => {
  assert.equal(agentePermitido("LRB", ACTIVOS, null), true);
  assert.equal(agentePermitido("", ACTIVOS, "CG"), true);
  assert.equal(agentePermitido(null, ACTIVOS, "CG"), true);
});

test("no se puede asignar a un inactivo", () => {
  assert.equal(agentePermitido("CG", ACTIVOS, null), false);
  assert.equal(agentePermitido("CG", ACTIVOS, "LRB"), false);
});

test("si el expediente ya lo tenía, se puede guardar igual", () => {
  assert.equal(agentePermitido("CG", ACTIVOS, "CG"), true);
});

test("la sigla se guarda en mayúsculas y sin espacios", () => {
  assert.equal(normalizarSiglaAgente("  l rb "), "LRB");
  assert.equal(normalizarSiglaAgente(null), "");
});

test("en enero Resoluciones asigna; el resto del año, solo la jefa", () => {
  const JEFA = "jefa.subdireccion@pj.gob.ar", DEPTO = "admin.resoluciones@pj.gob.ar";
  const dia = iso => new Date(iso);
  // De medianoche a medianoche de Argentina (UTC-3).
  assert.equal(puedeAsignar(DEPTO, dia("2028-01-01T02:59:59Z")), false);
  assert.equal(puedeAsignar(DEPTO, dia("2028-01-01T03:00:00Z")), true);
  // El de 2027 arranca el 29/12/2026 y sigue de corrido.
  assert.equal(puedeAsignar(DEPTO, dia("2026-12-29T02:59:59Z")), false);
  assert.equal(puedeAsignar(DEPTO, dia("2026-12-29T03:00:00Z")), true);
  assert.equal(puedeAsignar(DEPTO, dia("2027-01-01T02:59:59Z")), true);
  assert.equal(puedeAsignar(DEPTO, dia("2027-01-01T03:00:00Z")), true);
  assert.equal(puedeAsignar(DEPTO, dia("2027-02-01T02:59:59Z")), true);
  assert.equal(puedeAsignar(DEPTO, dia("2027-02-01T03:00:00Z")), false);
  assert.equal(puedeAsignar(JEFA, dia("2026-12-29T12:00:00Z")), true);

  const datos = { objeto: "X", agente: "LRB", prioritario: true, cantidadOfertas: 3 };
  assert.deepEqual(soloCamposDeJefa(datos, DEPTO, dia("2026-12-28T12:00:00Z")), { objeto: "X" });
  assert.deepEqual(soloCamposDeJefa(datos, DEPTO, dia("2027-01-15T12:00:00Z")), { objeto: "X", agente: "LRB" });
  assert.deepEqual(soloCamposDeJefa(datos, JEFA, dia("2027-01-15T12:00:00Z")), datos);
});
