"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Plus, Download, Search, X, Pencil, Trash2, Shield, List, Calculator } from "lucide-react";
import * as XLSX from "xlsx";
import { hoyLocalISO } from "@/lib/mesaEntradas";
import { puedeEditarIyV, puedeEliminarIyV } from "@/lib/cuadroIyV";
import { FUERZAS_CUSTODIA, CLAVES_FUERZA_CUSTODIA, MODALIDADES_CUSTODIA, PERIODICIDADES_CUSTODIA, ETIQUETA_PERIODICIDAD, personalDeCustodia, inferirFranja } from "@/lib/custodiasPolicia";
import ModulosCustodias from "./ModulosCustodias";

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const CLASE_INPUT = "w-full text-sm bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:outline-none focus:border-slate-500 placeholder:text-slate-400";
const franjaVacia = () => ({ horario: "", modalidad: "", periodicidad: "lv_habiles", modulos: "", efectivos: "1" });
const vacia = () => ({ beneficiario: "", grupo: "", domicilio: "", responsable: "", franjas: [franjaVacia()], personal: "", notas: "", fojas: "" });
const fmtNum = n => Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 1 });

async function enviar(url, method, body) {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || "Error del servidor (" + res.status + ")" };
    return data;
  } catch {
    return { error: "No hay conexión con el servidor" };
  }
}

// Excel con el formato de la planilla: una fila por franja horaria (las
// demás columnas, solo en la primera de cada servicio).
function exportarExcel(custodias, fuerza) {
  const conSecciones = custodias.some(c => c.grupo);
  const filas = [[FUERZAS_CUSTODIA[fuerza].nombre.toUpperCase() + " - " + FUERZAS_CUSTODIA[fuerza].descripcion],
    [...(conSecciones ? ["Sección"] : []), "N°", "Beneficiario", "Domicilio", "Juez / Responsable", "Horario y Cobertura", "Modalidad", "Periodicidad", "Módulos por día", "Efectivos", "Personal Asignado", "Notas / Observaciones", "Fs / Ref."]];
  custodias.forEach(c => {
    const franjas = c.franjas?.length ? c.franjas : [{ horario: "", modalidad: "" }];
    const i = numeroEnSeccion(custodias, c) - 1;
    franjas.forEach((f, j) => filas.push([...(conSecciones ? [j === 0 ? c.grupo || "" : ""] : []), ...(j === 0
      ? [i + 1, c.beneficiario, c.domicilio || "", c.responsable || "", f.horario, f.modalidad, ETIQUETA_PERIODICIDAD[f.periodicidad] || "", f.modulos ?? "", f.efectivos ?? "", personalDeCustodia(c).map(p => "• " + p).join("\n"), c.notas || "", c.fojas || ""]
      : ["", "", "", "", f.horario, f.modalidad, ETIQUETA_PERIODICIDAD[f.periodicidad] || "", f.modulos ?? "", f.efectivos ?? "", "", "", ""])]));
  });
  const ws = XLSX.utils.aoa_to_sheet(filas);
  ws["!cols"] = [...(conSecciones ? [36] : []), 6, 40, 34, 26, 42, 30, 26, 10, 10, 36, 30, 10].map(wch => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Custodias");
  XLSX.writeFile(wb, "custodias-" + fuerza.toLowerCase() + "-" + hoyLocalISO() + ".xlsx");
}

// N° de la custodia dentro de su sección (la planilla numera cada una
// desde 1).
export function numeroEnSeccion(lista, c) {
  return lista.filter(x => (x.grupo || "") === (c.grupo || "")).indexOf(c) + 1;
}

// Solapa Policía de Informática y Varios: una solapa por fuerza
// (Prefectura Naval Argentina, Policía de la Ciudad), cada una con sus
// custodias y el control de módulos de su contrato anual.
export default function PanelCustodias({ sesion, mostrarToast }) {
  const [fuerza, setFuerza] = useState(CLAVES_FUERZA_CUSTODIA[0]);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2"><Shield size={18} /> Policía</h2>
        <p className="text-xs text-slate-500">{FUERZAS_CUSTODIA[fuerza].descripcion}</p>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {CLAVES_FUERZA_CUSTODIA.map(k => (
          <button key={k} type="button" onClick={() => setFuerza(k)}
            className={"px-4 py-2 rounded-lg text-sm font-medium border transition-colors " + (fuerza === k ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50")}>
            {FUERZAS_CUSTODIA[k].nombre}
          </button>
        ))}
      </div>
      <CustodiasDeFuerza key={fuerza} fuerza={fuerza} sesion={sesion} mostrarToast={mostrarToast} />
    </div>
  );
}

// Las custodias de una fuerza (para Prefectura, la planilla "Custodias
// Organizado"; para la Ciudad, "Seguridad - Calles varias"), con alta,
// edición y baja, y el control de módulos.
function CustodiasDeFuerza({ fuerza, sesion, mostrarToast }) {
  const puedeEditar = puedeEditarIyV(sesion);
  const puedeEliminar = puedeEliminarIyV(sesion);
  const [custodias, setCustodias] = useState(null);
  const [texto, setTexto] = useState("");
  const [ficha, setFicha] = useState(null); // null | "nueva" | custodia
  const [aEliminar, setAEliminar] = useState(null);
  // Resultado de una eliminación: null | { ok, mensaje }
  const [resultado, setResultado] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [solapa, setSolapa] = useState("listado"); // "listado" | "modulos"

  useEffect(() => {
    let activo = true;
    fetch("/api/custodias?fuerza=" + fuerza).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!activo) return;
      if (!r.ok) { setCustodias([]); mostrarToast(data.error || "No se pudieron cargar las custodias"); return; }
      setCustodias(data.custodias || []);
    }).catch(() => { if (activo) { setCustodias([]); mostrarToast("No hay conexión con el servidor"); } });
    return () => { activo = false; };
    // Solo al montar: mostrarToast cambia en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Juntas por sección, en el orden en que aparece cada una.
  const lista = useMemo(() => {
    const todas = custodias || [];
    const orden = [...new Set(todas.map(c => c.grupo || ""))];
    return [...todas].sort((x, y) => orden.indexOf(x.grupo || "") - orden.indexOf(y.grupo || ""));
  }, [custodias]);
  const filtradas = useMemo(() => {
    const q = norm(texto.trim());
    if (!q) return lista;
    return lista.filter(c => [c.beneficiario, c.domicilio, c.responsable, c.personal, c.notas, c.fojas, ...(c.franjas || []).flatMap(f => [f.horario, f.modalidad])]
      .some(x => norm(x).includes(q)));
  }, [lista, texto]);

  async function guardar(datos) {
    const nueva = ficha === "nueva";
    const data = await enviar(nueva ? "/api/custodias" : "/api/custodias/" + ficha.id, nueva ? "POST" : "PUT", { ...datos, fuerza });
    if (data.error) return data;
    setCustodias(prev => (nueva ? [...prev, data.custodia] : prev.map(c => (c.id === data.custodia.id ? data.custodia : c))));
    setFicha(null);
    mostrarToast(nueva ? "Custodia agregada" : "Custodia actualizada");
    return data;
  }

  async function eliminar() {
    const c = aEliminar;
    setEliminando(true);
    const data = await enviar("/api/custodias/" + c.id, "DELETE");
    setEliminando(false);
    setAEliminar(null);
    if (data.error) { setResultado({ ok: false, mensaje: data.error }); return; }
    setCustodias(prev => prev.filter(x => x.id !== c.id));
    setResultado({ ok: true, mensaje: "Se eliminó la custodia de " + c.beneficiario + "." });
  }

  if (custodias === null) return <div className="py-16 text-center text-sm text-slate-500">Cargando las custodias...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 border-b border-slate-200">
        {[["listado", "Custodias", List], ["modulos", "Módulos y montos", Calculator]].map(([k, etiqueta, Icono]) => (
          <button key={k} type="button" onClick={() => setSolapa(k)}
            className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px flex items-center gap-1.5 " + (solapa === k ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
            <Icono size={13} /> {etiqueta}
          </button>
        ))}
      </div>

      {solapa === "modulos" ? (
        <ModulosCustodias fuerza={fuerza} custodias={lista} puedeEditar={puedeEditar} mostrarToast={mostrarToast} />
      ) : (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{FUERZAS_CUSTODIA[fuerza].nombre}</h3>
            <span className="text-[11px] text-slate-500">{texto ? filtradas.length + " de " + lista.length : lista.length} servicio{lista.length !== 1 ? "s" : ""} de custodia</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-64 max-w-full">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Buscar juzgado, juez, personal..." className={CLASE_INPUT + " text-xs py-1.5 pl-7"} />
            </div>
            <button type="button" onClick={() => exportarExcel(filtradas, fuerza)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
              <Download size={14} /> Exportar a Excel
            </button>
            {puedeEditar && (
              <button type="button" onClick={() => setFicha("nueva")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800">
                <Plus size={14} /> Agregar custodia
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1200px]">
            <thead>
              <tr className="text-left border-b border-slate-100 bg-slate-50/40 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                <th className="py-2 px-3 w-10">N°</th>
                <th className="py-2 px-3">Beneficiario</th>
                <th className="py-2 px-3">Domicilio</th>
                <th className="py-2 px-3">Juez / Responsable</th>
                <th className="py-2 px-3">Horario, cobertura y modalidad</th>
                <th className="py-2 px-3">Personal asignado</th>
                <th className="py-2 px-3">Notas</th>
                <th className="py-2 px-3 w-14">Fs.</th>
                {(puedeEditar || puedeEliminar) && <th className="py-2 px-3 w-20" />}
              </tr>
            </thead>
            <tbody>
              {filtradas.length === 0 ? (
                <tr><td colSpan={9} className="py-10 text-center text-sm text-slate-500">{lista.length ? "No hay custodias con esa búsqueda." : "Todavía no hay custodias cargadas."}</td></tr>
              ) : filtradas.map((c, i) => (
                <Fragment key={c.id}>
                {c.grupo && (c.grupo || "") !== (filtradas[i - 1]?.grupo || "") && (
                  <tr className="bg-slate-100/70 border-b border-slate-200"><td colSpan={9} className="py-1.5 px-3 text-[11px] font-semibold text-slate-700 uppercase tracking-wide">{c.grupo}</td></tr>
                )}
                <tr className="border-b border-slate-50 align-top text-xs text-slate-700 hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-semibold text-slate-400 tabular-nums">{numeroEnSeccion(lista, c)}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900 min-w-[200px]">{c.beneficiario}</td>
                  <td className="py-2.5 px-3 whitespace-pre-line min-w-[170px]">{c.domicilio || "-"}</td>
                  <td className="py-2.5 px-3 min-w-[140px]">{c.responsable || "-"}</td>
                  <td className="py-2.5 px-3 min-w-[240px]">
                    <ul className="space-y-1.5">
                      {(c.franjas || []).map((f, i) => (
                        <li key={i}>
                          <span className="block whitespace-pre-line">{f.horario || "-"}</span>
                          {f.modalidad && <span className="inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-800">{f.modalidad}</span>}
                          {f.modulos != null && (
                            <span className="block mt-0.5 text-[10px] text-slate-500">
                              {ETIQUETA_PERIODICIDAD[f.periodicidad]} · {fmtNum(f.modulos)} mód/día{f.efectivos > 1 ? " × " + f.efectivos + " efectivos" : ""}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px]">
                    {personalDeCustodia(c).length ? (
                      <ul className="space-y-0.5">{personalDeCustodia(c).map((p, i) => <li key={i}>• {p}</li>)}</ul>
                    ) : <span className="text-slate-400">Sin asignar</span>}
                  </td>
                  <td className="py-2.5 px-3 min-w-[120px] whitespace-pre-line">{c.notas || "-"}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">{c.fojas || "-"}</td>
                  {(puedeEditar || puedeEliminar) && (
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1">
                        {puedeEditar && <button type="button" onClick={() => setFicha(c)} title="Editar" className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"><Pencil size={14} /></button>}
                        {puedeEliminar && <button type="button" onClick={() => setAEliminar(c)} title="Eliminar" className="p-1.5 rounded-md hover:bg-red-50 text-red-600"><Trash2 size={14} /></button>}
                      </div>
                    </td>
                  )}
                </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {ficha && <FichaCustodia key={ficha === "nueva" ? "nueva" : ficha.id} fuerza={fuerza} grupos={[...new Set(lista.map(c => c.grupo).filter(Boolean))]} inicial={ficha === "nueva" ? null : ficha} onCerrar={() => setFicha(null)} onGuardar={guardar} />}

      {aEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={eliminando ? undefined : () => setAEliminar(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6 text-center">
            <h3 className="text-base font-semibold text-slate-900">¿Eliminar esta custodia?</h3>
            <p className="mt-2 text-sm text-slate-600">{aEliminar.beneficiario}</p>
            <p className="mt-1 text-xs text-slate-500">No se puede deshacer.</p>
            <div className="mt-5 flex justify-center gap-2">
              <button type="button" onClick={() => setAEliminar(null)} disabled={eliminando} className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium">Cancelar</button>
              <button type="button" onClick={eliminar} disabled={eliminando} className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-semibold disabled:opacity-50">
                {eliminando ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {resultado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setResultado(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className={"mx-auto w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold text-white " + (resultado.ok ? "bg-emerald-600" : "bg-red-600")}>{resultado.ok ? "✓" : "✕"}</div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">{resultado.ok ? "Custodia eliminada" : "No se pudo eliminar"}</h3>
            <p className="mt-1 text-sm text-slate-600">{resultado.mensaje}</p>
            <button type="button" onClick={() => setResultado(null)} className={"mt-5 px-6 py-2 rounded-lg text-white text-sm font-semibold " + (resultado.ok ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700")}>Aceptar</button>
          </div>
        </div>
      )}
    </div>
  );
}

// Alta o edición de una custodia: datos del destino, las franjas (horario
// y modalidad, una o varias) y el personal asignado (uno por línea).
function FichaCustodia({ fuerza, grupos, inicial, onCerrar, onGuardar }) {
  const [d, setD] = useState(() => (inicial ? { ...vacia(), ...inicial, franjas: inicial.franjas?.length ? inicial.franjas.map(f => ({ ...franjaVacia(), ...f, modulos: f.modulos != null ? String(f.modulos) : "", efectivos: f.efectivos != null ? String(f.efectivos) : "1" })) : vacia().franjas, personal: personalDeCustodia(inicial).join("\n") } : vacia()));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const set = (k, v) => setD(prev => ({ ...prev, [k]: v }));
  const setFranja = (i, k, v) => setD(prev => ({ ...prev, franjas: prev.franjas.map((f, j) => (j === i ? { ...f, [k]: v } : f)) }));

  async function guardar() {
    if (!d.beneficiario.trim()) { setError("Completá el beneficiario (juzgado o tribunal)"); return; }
    setGuardando(true); setError("");
    const r = await onGuardar(d);
    setGuardando(false);
    if (r?.error) setError(r.error);
  }

  const campo = (k, label, extra = {}) => (
    <label className={"block " + (extra.ancho ? "md:col-span-2" : "")}>
      <span className="text-xs font-medium text-slate-600">{label}</span>
      {extra.largo
        ? <textarea value={d[k]} onChange={e => set(k, e.target.value)} rows={extra.filas || 2} placeholder={extra.ejemplo} className={CLASE_INPUT + " mt-1 resize-y"} />
        : <input value={d[k]} onChange={e => set(k, e.target.value)} placeholder={extra.ejemplo} className={CLASE_INPUT + " mt-1"} />}
    </label>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={guardando ? undefined : onCerrar} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{inicial ? "Editar custodia" : "Nueva custodia"}</h2>
            <p className="text-xs text-slate-500">{FUERZAS_CUSTODIA[fuerza].nombre}</p>
          </div>
          <button type="button" onClick={onCerrar} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {campo("beneficiario", "Beneficiario (juzgado o tribunal) *", { ancho: true, ejemplo: "Tribunal Oral en lo Criminal Federal N° 2" })}
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-slate-600">Sección {grupos.length ? "" : "(opcional)"}</span>
              <input value={d.grupo || ""} onChange={e => set("grupo", e.target.value)} list="secciones-custodia" placeholder={grupos[0] || "Ej. Prevención de incendios"} className={CLASE_INPUT + " mt-1"} />
              <datalist id="secciones-custodia">{grupos.map(g => <option key={g} value={g} />)}</datalist>
            </label>
            {campo("domicilio", "Domicilio (y teléfono)", { largo: true, ejemplo: "Comodoro Py 2002, Piso 1°, CABA" })}
            {campo("responsable", "Juez / Responsable", { ejemplo: "Dr. ..." })}
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Horario, cobertura y modalidad <span className="font-normal text-slate-400">(1 módulo = 4 horas; si dejás vacíos los módulos, se calculan del horario)</span></p>
            <div className="space-y-2">
              {d.franjas.map((f, i) => {
                const auto = inferirFranja(f, d.franjas);
                return (
                  <div key={i} className="border border-slate-200 rounded-lg p-2.5 space-y-2 bg-slate-50/40">
                    <div className="grid grid-cols-1 md:grid-cols-[1fr_260px_auto] gap-2 items-start">
                      <textarea value={f.horario} onChange={e => setFranja(i, "horario", e.target.value)} rows={1} placeholder="Lunes a viernes: 13:30 a 21:30" className={CLASE_INPUT + " resize-y"} />
                      <input value={f.modalidad} onChange={e => setFranja(i, "modalidad", e.target.value)} list="modalidades-custodia" placeholder="Modalidad" className={CLASE_INPUT} />
                      <button type="button" onClick={() => setD(prev => ({ ...prev, franjas: prev.franjas.length > 1 ? prev.franjas.filter((_, j) => j !== i) : [franjaVacia()] }))}
                        title="Quitar esta franja" className="p-2 rounded-md hover:bg-slate-100 text-slate-500 justify-self-start"><X size={16} /></button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_110px] gap-2">
                      <label className="block">
                        <span className="text-[11px] text-slate-500">Periodicidad</span>
                        <select value={f.periodicidad || "lv_habiles"} onChange={e => setFranja(i, "periodicidad", e.target.value)} className={CLASE_INPUT + " mt-0.5 py-1.5"}>
                          {PERIODICIDADES_CUSTODIA.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">Módulos por día</span>
                        <input type="number" min="0" step="0.5" value={f.modulos} onChange={e => setFranja(i, "modulos", e.target.value)} placeholder={"Auto: " + auto.modulos} className={CLASE_INPUT + " mt-0.5 py-1.5"} />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">Efectivos</span>
                        <input type="number" min="1" step="1" value={f.efectivos} onChange={e => setFranja(i, "efectivos", e.target.value)} className={CLASE_INPUT + " mt-0.5 py-1.5"} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
            <datalist id="modalidades-custodia">{MODALIDADES_CUSTODIA.map(m => <option key={m} value={m} />)}</datalist>
            <button type="button" onClick={() => setD(prev => ({ ...prev, franjas: [...prev.franjas, franjaVacia()] }))}
              className="mt-2 flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"><Plus size={13} /> Agregar otra franja (ej. fines de semana)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {campo("personal", "Personal asignado (uno por línea)", { largo: true, filas: 4, ejemplo: "Cabo 1° ...\nAyudante de Tercera ..." })}
            <div className="space-y-3">
              {campo("notas", "Notas / Observaciones", { largo: true })}
              {campo("fojas", "Fs / Ref.", { ejemplo: "fs 11" })}
            </div>
          </div>
        </div>
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onCerrar} disabled={guardando} className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium">Cancelar</button>
            <button type="button" onClick={guardar} disabled={guardando} className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50">
              {guardando ? "Guardando..." : inicial ? "Guardar cambios" : "Agregar custodia"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
