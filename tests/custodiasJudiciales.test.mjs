import test from "node:test";
import assert from "node:assert/strict";
import { inhabilesJudicialesDe } from "../lib/diasHabiles.js";

test("los inhábiles judiciales computados no van con los feriados", () => {
  assert.deepEqual(inhabilesJudicialesDe([2026]), ["2026-11-16", "2026-12-24", "2026-12-31"]);
  assert.deepEqual(inhabilesJudicialesDe([2026], ["11-16"]), ["2026-12-24", "2026-12-31"]);
  assert.deepEqual(inhabilesJudicialesDe([2026], ["11-16", "12-24", "12-31"]), []);
});
