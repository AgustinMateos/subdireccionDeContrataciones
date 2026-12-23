"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Download, Save } from "lucide-react";
import * as XLSX from "xlsx";
import { fmtMoneda } from "@/lib/utils";
import { INHABILES_JUDICIALES, NOMBRES_INHABILES_JUDICIALES, inhabilesJudicialesDe } from "@/lib/diasHabiles";
import { FERIADOS_2026 } from "@/lib/constants";
import { hoyLocalISO } from "@/lib/mesaEntradas";
import {
  FUERZAS_CUSTODIA, ETIQUETA_PERIODICIDAD,
  completarFranjas, mesesDelContrato, modulosPorMesDeCustodia, judicialesComputados,
} from "@/lib/custodiasPolicia";

const CLASE_INPUT = "text-sm bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-slate-500 placeholder:text-slate-400";
const fmtNum = n => Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 1 });
// "45.000,50" o "45000.5" → número.
const aNumero = v => {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const n = Number(/,/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const DIAS_JUDICIALES = [...INHABILES_JUDICIALES].sort(); // "mm-dd"
const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const diaMes = mmdd => mmdd.slice(3) + "/" + mmdd.slice(0, 2);
const ABREV = { todos: "Todos los días", lv_habiles: "L a V hábiles", lv: "L a V", finde_feriados: "Sáb, dom y feriados", dia_por_medio: "Día por medio" };

// Control de módulos del contrato anual de custodias: por objetivo y por
// mes, los módulos (días de servicio × módulos por día × efectivos de cada
// franja) y los montos (× el valor del módulo de ese mes), con totales.
export default function ModulosCustodias({ fuerza, custodias, puedeEditar, mostrarToast }) {
  const anioActual = Number(hoyLocalISO().slice(0, 4));
  const [anio, setAnio] = useState(anioActual);
  const [aniosGuardados, setAniosGuardados] = useState([]);
  const [form, setForm] = useState(null); // { desde, hasta, expediente, valores: { mes: "texto" }, computados: ["mm-dd"] }
  const [guardado, setGuardado] = useState(null); // lo último guardado, para saber si hay cambios
  const [guardando, setGuardando] = useState(false);
  const [ver, setVer] = useState("ambos"); // "modulos" | "montos" | "ambos"
  const [valorParaTodos, setValorParaTodos] = useState("");
  const [feriados, setFeriados] = useState({ estado: "cargando", lista: [] });

  // Contrato del año elegido (o uno vacío, de enero a diciembre).
  useEffect(() => {
    let activo = true;
    setForm(null);
    fetch("/api/custodias/contrato?fuerza=" + fuerza + "&anio=" + anio).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!activo) return;
      if (!r.ok) mostrarToast(data.error || "No se pudo cargar el contrato");
      const c = data.contrato;
      const f = {
        desde: c?.desde || anio + "-01-01",
        hasta: c?.hasta || anio + "-12-31",
        expediente: c?.expediente || "",
        valores: Object.fromEntries(Object.entries(c?.valoresPorMes || {}).map(([m, v]) => [m, String(v).replace(".", ",")])),
        computados: judicialesComputados(c?.judicialesComputados),
      };
      setForm(f);
      setGuardado(JSON.stringify(f));
      setAniosGuardados(data.anios || []);
    }).catch(() => { if (activo) { mostrarToast("No hay conexión con el servidor"); setForm({ desde: anio + "-01-01", hasta: anio + "-12-31", expediente: "", valores: {}, computados: [] }); } });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anio]);

  // Feriados nacionales de los años del contrato, más los inhábiles
  // judiciales que el contrato no computa como día hábil.
  const aniosPeriodo = useMemo(() => {
    if (!form) return "";
    const a = Number(form.desde.slice(0, 4)), b = Number(form.hasta.slice(0, 4));
    if (!(a >= 2000 && b <= 2100 && b >= a)) return "";
    return Array.from({ length: Math.min(b - a + 1, 3) }, (_, i) => a + i).join(",");
  }, [form]);
  useEffect(() => {
    if (!aniosPeriodo) return;
    let activo = true;
    setFeriados(f => ({ ...f, estado: "cargando" }));
    fetch("/api/feriados?anios=" + aniosPeriodo)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(d => { if (activo) setFeriados({ estado: "ok", lista: d.feriados || [] }); })
      .catch(() => { if (activo) setFeriados({ estado: "error", lista: FERIADOS_2026 }); });
    return () => { activo = false; };
  }, [aniosPeriodo]);
  const computados = form?.computados;
  const feriadosSet = useMemo(
    () => new Set([...feriados.lista, ...inhabilesJudicialesDe(aniosPeriodo.split(",").filter(Boolean).map(Number), computados)]),
    [feriados.lista, aniosPeriodo, computados]
  );
  const alternarJudicial = mmdd => setForm(f => ({
    ...f, computados: judicialesComputados(f.computados.includes(mmdd) ? f.computados.filter(d => d !== mmdd) : [...f.computados, mmdd]),
  }));
  // Qué día de la semana cae en el período ("lunes"), para saber si cambia algo.
  const cuandoCae = mmdd => {
    const fechas = aniosPeriodo.split(",").filter(Boolean).map(a => a + "-" + mmdd).filter(iso => iso >= form.desde && iso <= form.hasta);
    if (!fechas.length) return "fuera del período";
    return fechas.map(iso => DIAS_SEMANA[new Date(iso + "T00:00:00Z").getUTCDay()] + (fechas.length > 1 ? " " + iso.slice(0, 4) : "")).join(", ");
  };

  const meses = useMemo(() => (form ? mesesDelContrato(form.desde, form.hasta) : []), [form]);
  const valorMes = mes => aNumero(form?.valores?.[mes]);

  const filas = useMemo(() => {
    if (!form || form.hasta < form.desde) return [];
    return custodias.map(c => {
      const porMes = modulosPorMesDeCustodia(c, form.desde, form.hasta, feriadosSet);
      const totalModulos = meses.reduce((s, m) => s + (porMes[m.mes] || 0), 0);
      const totalMonto = meses.reduce((s, m) => s + (porMes[m.mes] || 0) * valorMes(m.mes), 0);
      return { c, n: custodias.filter(x => (x.grupo || "") === (c.grupo || "")).indexOf(c) + 1, porMes, totalModulos, totalMonto };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [custodias, form, feriadosSet, meses]);

  const totalMes = mes => filas.reduce((s, f) => s + (f.porMes[mes] || 0), 0);
  const totalModulos = filas.reduce((s, f) => s + f.totalModulos, 0);
  const totalMonto = filas.reduce((s, f) => s + f.totalMonto, 0);
  const mesesSinValor = meses.filter(m => !valorMes(m.mes));
  const hayCambios = form && guardado !== JSON.stringify(form);

  async function guardar() {
    setGuardando(true);
    try {
      const res = await fetch("/api/custodias/contrato", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fuerza, anio, desde: form.desde, hasta: form.hasta, expediente: form.expediente, judicialesComputados: form.computados,
          valoresPorMes: Object.fromEntries(meses.map(m => [m.mes, valorMes(m.mes)]).filter(([, v]) => v > 0)) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { mostrarToast(data.error || "No se pudo guardar"); return; }
      setGuardado(JSON.stringify(form));
      setAniosGuardados(prev => [...new Set([...prev, anio])].sort((a, b) => b - a));
      mostrarToast("Contrato " + anio + " guardado");
    } catch {
      mostrarToast("No hay conexión con el servidor");
    } finally {
      setGuardando(false);
    }
  }

  function exportar() {
    const titulo = "CUSTODIAS " + FUERZAS_CUSTODIA[fuerza].nombre.toUpperCase() + " - CONTRATO " + anio
      + (form.expediente ? " - EXP. " + form.expediente : "");
    const encabezado = ["N°", "Objetivo", ...meses.map(m => m.nombre), "Total"];
    const hoja = (nombre, valor, total) => {
      const ws = XLSX.utils.aoa_to_sheet([
        [titulo + " - " + nombre.toUpperCase()],
        encabezado,
        ...filas.map(f => [f.n, (f.c.grupo ? f.c.grupo + " - " : "") + f.c.beneficiario, ...meses.map(m => valor(f, m.mes)), total(f)]),
        ["", "TOTAL", ...meses.map(m => filas.reduce((s, f) => s + valor(f, m.mes), 0)), filas.reduce((s, f) => s + total(f), 0)],
      ]);
      ws["!cols"] = [{ wch: 5 }, { wch: 50 }, ...meses.map(() => ({ wch: 14 })), { wch: 16 }];
      return ws;
    };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, hoja("Módulos", (f, mes) => f.porMes[mes] || 0, f => f.totalModulos), "Módulos");
    XLSX.utils.book_append_sheet(wb, hoja("Montos", (f, mes) => (f.porMes[mes] || 0) * valorMes(mes), f => f.totalMonto), "Montos");
    const detalle = [["N°", "Objetivo", "Franja", "Periodicidad", "Módulos por día", "Efectivos"]];
    filas.forEach(f => completarFranjas(f.c.franjas).forEach((fr, j) => detalle.push([j ? "" : f.n, j ? "" : f.c.beneficiario, fr.horario, ETIQUETA_PERIODICIDAD[fr.periodicidad], fr.modulos, fr.efectivos])));
    detalle.push([], ["", "Inhábiles judiciales"], ...DIAS_JUDICIALES.map(d => ["", diaMes(d) + " - " + NOMBRES_INHABILES_JUDICIALES[d], form.computados.includes(d) ? "Se computa como día hábil" : "No se computa como día hábil"]));
    const wsDet = XLSX.utils.aoa_to_sheet(detalle);
    wsDet["!cols"] = [{ wch: 5 }, { wch: 50 }, { wch: 50 }, { wch: 28 }, { wch: 14 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, wsDet, "Cálculo");
    const wsVal = XLSX.utils.aoa_to_sheet([["Mes", "Valor del módulo"], ...meses.map(m => [m.nombre, valorMes(m.mes)])]);
    wsVal["!cols"] = [{ wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsVal, "Valor del módulo");
    XLSX.writeFile(wb, "custodias-" + fuerza.toLowerCase() + "-modulos-" + anio + ".xlsx");
  }

  if (!form) return <div className="py-16 text-center text-sm text-slate-500">Cargando el contrato...</div>;

  const opcionesAnio = [...new Set([anioActual - 1, anioActual, anioActual + 1, ...aniosGuardados])].sort((a, b) => b - a);
  const celda = (modulos, mes) => {
    if (!modulos) return <span className="text-slate-300">-</span>;
    const monto = modulos * valorMes(mes);
    if (ver === "modulos") return fmtNum(modulos);
    if (ver === "montos") return monto ? fmtMoneda(monto) : <span className="text-slate-400">s/valor</span>;
    return (<><span className="block">{fmtNum(modulos)}</span><span className="block text-[10px] text-slate-500">{monto ? fmtMoneda(monto) : "s/valor"}</span></>);
  };

  return (
    <div className="space-y-4">
      {/* Contrato del año: período, expediente y valor del módulo por mes */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-end gap-3 flex-wrap">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Contrato</span>
            <select value={anio} onChange={e => setAnio(Number(e.target.value))} className={CLASE_INPUT + " mt-1 block"}>
              {opcionesAnio.map(a => <option key={a} value={a}>{a}{aniosGuardados.includes(a) ? "" : " (sin cargar)"}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Desde</span>
            <input type="date" value={form.desde} disabled={!puedeEditar} onChange={e => setForm(f => ({ ...f, desde: e.target.value }))} className={CLASE_INPUT + " mt-1 block"} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Hasta</span>
            <input type="date" value={form.hasta} disabled={!puedeEditar} onChange={e => setForm(f => ({ ...f, hasta: e.target.value }))} className={CLASE_INPUT + " mt-1 block"} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Expediente</span>
            <input value={form.expediente} disabled={!puedeEditar} onChange={e => setForm(f => ({ ...f, expediente: e.target.value }))} placeholder="N° de expediente" className={CLASE_INPUT + " mt-1 block w-48"} />
          </label>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={exportar} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
              <Download size={14} /> Exportar a Excel
            </button>
            {puedeEditar && (
              <button type="button" onClick={guardar} disabled={guardando || !hayCambios}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-40">
                <Save size={14} /> {guardando ? "Guardando..." : hayCambios ? "Guardar contrato" : "Guardado"}
              </button>
            )}
          </div>
        </div>
        {form.hasta < form.desde && <p className="text-xs font-medium text-red-700">El fin del contrato es anterior al inicio.</p>}

        <div>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            <p className="text-xs font-medium text-slate-600">Valor del módulo por mes</p>
            {puedeEditar && (
              <div className="flex items-center gap-1.5">
                <input value={valorParaTodos} onChange={e => setValorParaTodos(e.target.value)} placeholder="Ej. 45.000" className={CLASE_INPUT + " w-28 text-xs py-1"} />
                <button type="button" disabled={!aNumero(valorParaTodos)}
                  onClick={() => setForm(f => ({ ...f, valores: Object.fromEntries(meses.map(m => [m.mes, valorParaTodos])) }))}
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                  Aplicar a todos los meses
                </button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-12 gap-2">
            {meses.map(m => (
              <label key={m.mes} className="block">
                <span className="text-[11px] text-slate-500">{m.nombre}</span>
                <input value={form.valores[m.mes] || ""} disabled={!puedeEditar} placeholder="$"
                  onChange={e => setForm(f => ({ ...f, valores: { ...f.valores, [m.mes]: e.target.value } }))}
                  className={CLASE_INPUT + " w-full text-xs py-1 tabular-nums " + (valorMes(m.mes) ? "" : "border-amber-300 bg-amber-50/40")} />
              </label>
            ))}
          </div>
          {mesesSinValor.length > 0 && meses.length > 0 && (
            <p className="mt-1.5 text-[11px] text-amber-700">{mesesSinValor.length === meses.length ? "Cargá el valor del módulo para ver los montos." : "Sin valor del módulo: " + mesesSinValor.map(m => m.nombre).join(", ") + "."}</p>
          )}
          {feriados.estado === "error" && <p className="mt-1 text-[11px] text-amber-700">No se pudieron traer los feriados: se usan los de 2026 cargados en el sistema.</p>}
        </div>

        <div>
          <p className="text-xs font-medium text-slate-600 mb-1.5">Inhábiles judiciales: ¿se computan como día hábil?</p>
          <div className="flex flex-wrap gap-2">
            {DIAS_JUDICIALES.map(d => (
              <label key={d} className={"flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs " + (form.computados.includes(d) ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-300 bg-white text-slate-600") + (puedeEditar ? " cursor-pointer" : "")}>
                <input type="checkbox" checked={form.computados.includes(d)} disabled={!puedeEditar} onChange={() => alternarJudicial(d)} />
                <span>
                  <span className="font-medium">{diaMes(d)}</span> · {NOMBRES_INHABILES_JUDICIALES[d]} <span className="opacity-70">({cuandoCae(d)})</span>
                  <span className="block text-[11px] font-medium">{form.computados.includes(d) ? "Se computa" : "No se computa"}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Si se computa, suma en las franjas de lunes a viernes hábiles y deja de contar como feriado en las de sábados, domingos y feriados. Las demás franjas no cambian.</p>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Total de módulos</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{fmtNum(totalModulos)}</p>
          <p className="text-[11px] text-slate-500">{filas.length} objetivo{filas.length !== 1 ? "s" : ""} · {meses.length} mes{meses.length !== 1 ? "es" : ""}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Monto total</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{fmtMoneda(totalMonto)}</p>
          <p className="text-[11px] text-slate-500">{mesesSinValor.length ? "Falta el valor de " + mesesSinValor.length + " mes" + (mesesSinValor.length !== 1 ? "es" : "") : "Con el valor del módulo de cada mes"}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Promedio mensual</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{fmtNum(meses.length ? totalModulos / meses.length : 0)} <span className="text-sm font-normal text-slate-500">módulos</span></p>
          <p className="text-[11px] text-slate-500">{fmtMoneda(meses.length ? totalMonto / meses.length : 0)} por mes</p>
        </div>
      </div>

      {/* Matriz objetivo × mes */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Módulos y montos por objetivo y por mes</h3>
            <span className="text-[11px] text-slate-500">Días de servicio de cada franja × módulos por día × efectivos (1 módulo = 4 horas). Se corrigen desde la ficha de cada custodia.</span>
          </div>
          <div className="flex rounded-md border border-slate-300 overflow-hidden text-xs font-medium">
            {[["modulos", "Módulos"], ["montos", "Montos"], ["ambos", "Ambos"]].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setVer(k)} className={"px-3 py-1.5 " + (ver === k ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-50")}>{l}</button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left border-b border-slate-100 bg-slate-50/40 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                <th className="py-2 px-3 w-8 sticky left-0 bg-slate-50">N°</th>
                <th className="py-2 px-3 min-w-[260px] sticky left-8 bg-slate-50">Objetivo</th>
                {meses.map(m => <th key={m.mes} className="py-2 px-2 text-right whitespace-nowrap">{m.etiqueta}</th>)}
                <th className="py-2 px-3 text-right bg-slate-100/70">Total</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr><td colSpan={meses.length + 3} className="py-10 text-center text-sm text-slate-500">No hay custodias cargadas.</td></tr>
              ) : filas.map((f, i) => (
                <Fragment key={f.c.id}>
                {f.c.grupo && f.c.grupo !== (filas[i - 1]?.c.grupo || "") && (
                  <tr className="bg-slate-100/70 border-b border-slate-200">
                    <td colSpan={2} className="py-1.5 px-3 text-[11px] font-semibold text-slate-700 uppercase tracking-wide sticky left-0 bg-slate-100">{f.c.grupo}</td>
                    <td colSpan={meses.length + 1} />
                  </tr>
                )}
                <tr className="border-b border-slate-50 align-top hover:bg-slate-50/60">
                  <td className="py-2 px-3 font-semibold text-slate-400 tabular-nums sticky left-0 bg-white">{f.n}</td>
                  <td className="py-2 px-3 sticky left-8 bg-white">
                    <span className="block font-medium text-slate-900">{f.c.beneficiario}</span>
                    {completarFranjas(f.c.franjas).map((fr, j) => (
                      <span key={j} className="block text-[10px] text-slate-500">
                        {ABREV[fr.periodicidad]} · {fmtNum(fr.modulos)} mód/día{fr.efectivos > 1 ? " × " + fr.efectivos + " efectivos" : ""}
                      </span>
                    ))}
                  </td>
                  {meses.map(m => <td key={m.mes} className="py-2 px-2 text-right tabular-nums whitespace-nowrap text-slate-700">{celda(f.porMes[m.mes] || 0, m.mes)}</td>)}
                  <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap font-semibold text-slate-900 bg-slate-50/70">
                    {ver !== "montos" && <span className="block">{fmtNum(f.totalModulos)}</span>}
                    {ver !== "modulos" && <span className={"block " + (ver === "ambos" ? "text-[10px] font-medium text-slate-600" : "")}>{fmtMoneda(f.totalMonto)}</span>}
                  </td>
                </tr>
                {f.c.grupo && f.c.grupo !== (filas[i + 1]?.c.grupo || "") && (() => {
                  const delGrupo = filas.filter(x => x.c.grupo === f.c.grupo);
                  const mods = mes => delGrupo.reduce((s, x) => s + (x.porMes[mes] || 0), 0);
                  const totMods = delGrupo.reduce((s, x) => s + x.totalModulos, 0);
                  const totMonto = delGrupo.reduce((s, x) => s + x.totalMonto, 0);
                  return (
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-700 font-medium">
                      <td className="py-1.5 px-3 sticky left-0 bg-slate-50" />
                      <td className="py-1.5 px-3 text-[11px] sticky left-8 bg-slate-50">Subtotal de la sección</td>
                      {meses.map(m => <td key={m.mes} className="py-1.5 px-2 text-right tabular-nums whitespace-nowrap">{celda(mods(m.mes), m.mes)}</td>)}
                      <td className="py-1.5 px-3 text-right tabular-nums whitespace-nowrap bg-slate-100/70">
                        {ver !== "montos" && <span className="block">{fmtNum(totMods)}</span>}
                        {ver !== "modulos" && <span className={"block " + (ver === "ambos" ? "text-[10px]" : "")}>{fmtMoneda(totMonto)}</span>}
                      </td>
                    </tr>
                  );
                })()}
                </Fragment>
              ))}
            </tbody>
            {filas.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <td className="py-2 px-3 sticky left-0 bg-slate-50" />
                  <td className="py-2 px-3 sticky left-8 bg-slate-50 uppercase text-[11px] tracking-wide">Total del mes</td>
                  {meses.map(m => {
                    const mods = totalMes(m.mes);
                    return (
                      <td key={m.mes} className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                        {ver !== "montos" && <span className="block">{fmtNum(mods)}</span>}
                        {ver !== "modulos" && <span className={"block " + (ver === "ambos" ? "text-[10px] font-medium text-slate-600" : "")}>{valorMes(m.mes) ? fmtMoneda(mods * valorMes(m.mes)) : "s/valor"}</span>}
                      </td>
                    );
                  })}
                  <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap bg-slate-100">
                    {ver !== "montos" && <span className="block">{fmtNum(totalModulos)}</span>}
                    {ver !== "modulos" && <span className={"block " + (ver === "ambos" ? "text-[10px]" : "")}>{fmtMoneda(totalMonto)}</span>}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
