import test from "node:test";
import assert from "node:assert/strict";
import { modulosPorDias, combinarModalidades } from "../lib/cotizacionPolicia.js";

const habiles = [{ mes: "2026-09", etiqueta: "Septiembre 2026", dias: 22 }, { mes: "2026-10", etiqueta: "Octubre 2026", dias: 21 }];
const findes = [{ mes: "2026-09", etiqueta: "Septiembre 2026", dias: 8 }, { mes: "2026-10", etiqueta: "Octubre 2026", dias: 10 }];

test("una sola modalidad: días × módulos × oficiales × valor", () => {
  const r = combinarModalidades([{ key: "lv_habiles", meses: modulosPorDias(habiles, 2, 3) }], () => 100);
  assert.equal(r.totalModulos, 43 * 6);
  assert.equal(r.costoTotal, 43 * 600);
  assert.equal(r.modalidades[0].dias, 43);
});

test("dos modalidades, cada una con sus oficiales y módulos, y valor distinto por mes", () => {
  const r = combinarModalidades([
    { key: "lv_habiles", meses: modulosPorDias(habiles, 2, 2) },
    { key: "finde_feriados", meses: modulosPorDias(findes, 3, 1) },
  ], mes => (mes === "2026-09" ? 100 : 200));
  assert.deepEqual(r.desglose.map(m => m.modulos), [88 + 24, 84 + 30]);
  assert.deepEqual(r.desglose.map(m => m.monto), [11200, 22800]);
  assert.deepEqual(r.modalidades.map(m => m.modulos), [172, 54]);
  assert.equal(r.costoTotal, 34000);
  assert.deepEqual(r.desglose[0].porModalidad.finde_feriados, { dias: 8, modulos: 24 });
});

test("con la discontinua: suma sus módulos y agrega los meses que la otra no tiene, en orden", () => {
  const r = combinarModalidades([
    { key: "finde_feriados", meses: modulosPorDias(findes, 1, 1) },
    { key: "discontinua", meses: [
      { mes: "2026-08", etiqueta: "Agosto 2026", dias: null, modulos: 5 },
      { mes: "2026-09", etiqueta: "Septiembre 2026", dias: null, modulos: 12 },
    ] },
  ], () => 10);
  assert.deepEqual(r.desglose.map(m => m.mes), ["2026-08", "2026-09", "2026-10"]);
  assert.equal(r.totalModulos, 35);
  assert.equal(r.modalidades[1].dias, null);
});
