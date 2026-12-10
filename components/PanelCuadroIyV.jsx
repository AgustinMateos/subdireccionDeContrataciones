"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Plus, Download, Trash2, ArrowRight, ArrowUp, Archive, Search, MessageSquare, Bell, ChevronDown, ChevronRight } from "lucide-react";
import * as XLSX from "xlsx";
import { fmtFecha } from "@/lib/utils";
import { hoyLocalISO } from "@/lib/mesaEntradas";
import {
  HOJAS_IYV, ORDEN_HOJAS_IYV, TIPOS_IYV, AGENTES_IYV, SITUACIONES_IYV, camposDeHoja, campoIyV, diasHasta, ultimoMovIyV,
  sectoresIyV, estadosIyV, puedeEditarIyV, puedeEliminarIyV, bloqueVacioIyV, camposObsIyV, claveObsIyV,
  demoraInicioIyV,
  mesesDeAtrasoIyV, etiquetaMesIyV, leerMotivosAtrasoIyV, unirMotivosAtrasoIyV, MOTIVOS_DEMORA_IYV, MOTIVOS_FRACASO_IYV, MOTIVOS_ATRASO_IYV,
  RESOLUCIONES_CONV_IYV, ENCUADRES_IYV, contratacionesIyV, RESOLUCION_DE_EXP_IYV, FRENADO_DE_EXP_IYV, resolucionesIyV, expDeBloqueIyV, siguienteSubidaIyV, TITULO_BLOQUE_IYV,
  ORDEN_BLOQUES_IYV, datoBloqueIyV,
  PRORROGA_MESES_IYV, tieneProrrogaIyV, avisosVencimientoIyV, avisoVistoIyV,
} from "@/lib/cuadroIyV";
import Paginacion, { OPCIONES_POR_PAGINA } from "./Paginacion";
import CampoOpciones from "./CampoOpciones";
import { FiltroColumna } from "./PanelResoluciones";
import { expParaBuscar } from "@/lib/numeroExpediente";
import { PARTIDAS_INCISO_4, noLlevaOrdenCompra, NO_LLEVA_OC } from "@/lib/inciso4";
import { Paso, Campo, BotonOpcion, Entrada, ElegirDeLista, ElegirDia, CLASE_ENTRADA } from "./FormularioFacil";
import EtiquetaResolucion from "./EtiquetaResolucion";
import AnalisisLicitaciones from "./AnalisisLicitaciones";
import PresupuestoBienesDeUso from "./PresupuestoBienesDeUso";
import { PRESUPUESTO_IYV } from "@/lib/presupuestoIyV";
import { FUEROS_RESOLUCIONES } from "@/lib/resoluciones";
import { ORGANISMOS } from "@/lib/constants";
import { unirMotivos, esFrenado, textoFrenado } from "@/lib/resolucionConv";

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const CLASE_INPUT = "w-full text-xs font-normal bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 hover:border-slate-500 transition-colors focus:outline-none focus:border-slate-500 placeholder:text-slate-400";
// Color de la cabecera de cada bloque de la tabla y la ficha.
const COLOR_BLOQUE = {
  vigente: "bg-emerald-50 text-emerald-800 border-emerald-200",
  continuidad: "bg-amber-50 text-amber-800 border-amber-200",
  renovacion: "bg-sky-50 text-sky-800 border-sky-200",
};
// Columnas de inicio que muestran cuántos días faltan.
const CON_DIAS = ["cInicio", "rInicio"];

// Sin referencias a bienes de uso: ni la partida (filtro, ficha, Excel)
// ni las solapas Presupuesto y Análisis (que muestra y filtra la partida).
const MOSTRAR_PRESUPUESTO = false;
const MOSTRAR_ANALISIS = false;

const filtroVacio = () => ({ resolucion: "", texto: "", grupo: "", tipoServicio: "", agente: "", sector: "", estado: "", situacion: "", anioMov: "" });

// Días que faltan para una fecha (o hace cuántos pasó), como etiqueta.
function EtiquetaDias({ dias }) {
  if (dias == null) return null;
  const clase = dias < 0 ? "bg-slate-100 text-slate-500 border-slate-200"
    : dias <= 30 ? "bg-red-50 text-red-700 border-red-200"
      : dias <= 90 ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200";
  return (
    <span className={"block mt-0.5 w-fit text-[10px] font-medium px-1.5 py-0.5 rounded border whitespace-nowrap " + clase}>
      {dias < 0 ? "hace " + -dias + " d" : dias === 0 ? "hoy" : "faltan " + dias + " d"}
    </span>
  );
}

// Cuánto se corrió el inicio real respecto del estimado (ver demoraInicioIyV).
function EtiquetaDemoraInicio({ estimado, real }) {
  const p = demoraInicioIyV(estimado, real);
  if (!p) return null;
  const clase = p.dias > 0 ? "bg-amber-50 text-amber-800 border-amber-200"
    : p.dias < 0 ? "bg-sky-50 text-sky-800 border-sky-200" : "bg-emerald-50 text-emerald-700 border-emerald-200";
  const texto = p.dias === 0 ? "Empezó en la fecha estimada"
    : "Empezó " + p.texto + (p.meses ? " (" + Math.abs(p.dias) + " días)" : "") + (p.dias > 0 ? " después de lo estimado" : " antes de lo estimado");
  return <span className={"block mt-1 w-fit text-[11px] font-medium px-1.5 py-0.5 rounded border " + clase}>{texto}</span>;
}

// Motivos del atraso del inicio: un renglón por mes (los del atraso y los
// que ya tengan un motivo cargado), con la lista de motivos de demora y de
// fracaso; "Otro" se escribe a mano.
function MotivosAtraso({ label, meses, valor, onChange, puedeEditar }) {
  const motivos = leerMotivosAtrasoIyV(valor);
  const todos = [...new Set([...meses, ...Object.keys(motivos)])].sort();
  if (!todos.length) return null;
  const cambiar = (mes, v) => onChange(unirMotivosAtrasoIyV({ ...motivos, [mes]: v }));
  return (
    <div className="md:col-span-2">
      <p className="text-sm font-medium text-slate-800 mb-1.5">{label}</p>
      <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 bg-white">
        {todos.map(mes => {
          const v = motivos[mes] || "";
          const enLista = !v || MOTIVOS_ATRASO_IYV.includes(v);
          const fueraDelAtraso = !meses.includes(mes);
          return (
            <div key={mes} className="flex flex-wrap items-center gap-2 px-3 py-2">
              <span className={"w-36 shrink-0 text-sm font-medium " + (fueraDelAtraso ? "text-slate-400" : "text-slate-700")}
                title={fueraDelAtraso ? "Este mes ya no está dentro del atraso (cambiaron las fechas)" : undefined}>
                {etiquetaMesIyV(mes)}
              </span>
              {!puedeEditar ? (
                <span className="text-sm text-slate-900">{v || "-"}</span>
              ) : (
                <>
                  <select value={enLista ? v : "Otro"} onChange={e => cambiar(mes, e.target.value)}
                    className="flex-1 min-w-[220px] text-base border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-slate-800">
                    <option value="">Sin motivo cargado</option>
                    <optgroup label="Demora">{MOTIVOS_DEMORA_IYV.map(m => <option key={m} value={m}>{m}</option>)}</optgroup>
                    <optgroup label="Fracaso de la convocatoria">{MOTIVOS_FRACASO_IYV.map(m => <option key={m} value={m}>{m}</option>)}</optgroup>
                    <option value="Otro">Otro (escribirlo)</option>
                  </select>
                  {!enLista && (
                    <input autoFocus={v === "Otro"} value={v === "Otro" ? "" : v} placeholder="Escribí el motivo"
                      onChange={e => cambiar(mes, e.target.value || "Otro")}
                      className="flex-1 min-w-[200px] text-base border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-800" />
                  )}
                  {fueraDelAtraso && (
                    <button type="button" onClick={() => cambiar(mes, "")} className="text-xs text-slate-500 hover:text-red-600">Quitar</button>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Las observaciones de un historial, en texto ("12/11/2026 Ana: ...").
const textoObs = lista => (lista || []).map(o => fmtFecha(String(o.fecha).slice(0, 10)) + " " + o.usuario + ": " + o.texto).join("\n");

// Excel de lo que se ve (la solapa con sus filtros), con todas las
// columnas; las observaciones, con su historial por N° de expediente.
function exportarExcel(hoja, filas, obsPorClave) {
  const def = HOJAS_IYV[hoja];
  const campos = def.bloques.flatMap(b => b.campos.filter(campo => !campo.partida).map(campo => ({ ...campo, bloque: b })));
  const titulo = campo => (campo.bloque === def.bloques[0] ? campo.label : campo.bloque.titulo + " - " + campo.label).toUpperCase();
  const valor = (f, campo) => (campo.historial ? textoObs(obsPorClave.get(claveObsIyV(f.datos, f.id, campo))) : f.datos?.[campo.k] || "");
  const datos = [campos.map(titulo), ...filas.map(f => campos.map(campo => valor(f, campo)))];
  const ws = XLSX.utils.aoa_to_sheet(datos);
  ws["!cols"] = campos.map(campo => ({ wch: campo.largo || campo.historial ? 50 : campo.exp ? 16 : 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, def.etiqueta.slice(0, 31));
  XLSX.writeFile(wb, "informatica-y-varios-" + hoja + "-" + hoyLocalISO() + ".xlsx");
}

// Excel de los N° de expediente de los bloques elegidos (vigente,
// continuidad, renovación) de las filas que se ven: un renglón por
// expediente, agrupados por bloque, con los datos del servicio y del bloque.
const COLUMNAS_EXP_BLOQUE = [
  ["Exp.", "exp", 16], ["Contratación", "contratacion", 28], ["Monto $", "montoPesos", 18], ["Monto USD", "montoUsd", 16],
  ["Inicio", "inicio", 12], ["Vencimiento", "vencimiento", 12], ["Adjudicatario", "adjudicatario", 28],
  ["Último movimiento", "ultimoMov", 14], ["Sector", "sector", 18], ["Estado de convocatoria", "estadoConvocatoria", 24],
];
const COLUMNAS_SERVICIO = [["Tipo", "tipoServicio", 12], ["Agente", "agente", 8], ["Organismo", "organismo", 30], ["Objeto", "objeto", 50]];
function filasExpedientesIyV(filas, bloques) {
  return ORDEN_BLOQUES_IYV.filter(b => bloques.includes(b))
    .flatMap(b => filas.filter(f => expDeBloqueIyV(f.datos, b)).map(f => ({ b, d: f.datos })));
}
function exportarExpedientes(hoja, filas, bloques) {
  const renglones = filasExpedientesIyV(filas, bloques);
  const datos = [
    ["BLOQUE", ...COLUMNAS_EXP_BLOQUE.slice(0, 1), ...COLUMNAS_SERVICIO, ...COLUMNAS_EXP_BLOQUE.slice(1)].map(c => (Array.isArray(c) ? c[0] : c).toUpperCase()),
    ...renglones.map(({ b, d }) => [
      TITULO_BLOQUE_IYV[b][0].toUpperCase() + TITULO_BLOQUE_IYV[b].slice(1),
      datoBloqueIyV(d, b, "exp"),
      ...COLUMNAS_SERVICIO.map(([, k]) => d[k] || ""),
      ...COLUMNAS_EXP_BLOQUE.slice(1).map(([, k]) => datoBloqueIyV(d, b, k)),
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(datos);
  ws["!cols"] = [{ wch: 14 }, ...[...COLUMNAS_EXP_BLOQUE.slice(0, 1), ...COLUMNAS_SERVICIO, ...COLUMNAS_EXP_BLOQUE.slice(1)].map(c => ({ wch: c[2] }))];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Expedientes");
  const nombre = bloques.length === ORDEN_BLOQUES_IYV.length ? "todos" : ORDEN_BLOQUES_IYV.filter(b => bloques.includes(b)).join("-");
  XLSX.writeFile(wb, "informatica-y-varios-" + hoja + "-expedientes-" + nombre + "-" + hoyLocalISO() + ".xlsx");
}

// Botón con un menú para elegir los bloques y bajar sus expedientes.
function ExportarExpedientes({ hoja, filas }) {
  const [abierto, setAbierto] = useState(false);
  const [bloques, setBloques] = useState(ORDEN_BLOQUES_IYV);
  const cantidad = filasExpedientesIyV(filas, bloques).length;
  const alternar = b => setBloques(prev => (prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]));
  return (
    <div className="relative">
      <button type="button" onClick={() => setAbierto(a => !a)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
        <Download size={14} /> Exportar expedientes
      </button>
      {abierto && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setAbierto(false)} />
          <div className="absolute right-0 mt-1 z-20 w-60 bg-white border border-slate-200 rounded-lg shadow-lg p-3">
            <p className="text-[11px] text-slate-500 mb-2">N° de expediente de las filas que se ven, de los bloques:</p>
            {ORDEN_BLOQUES_IYV.map(b => (
              <label key={b} className="flex items-center gap-2 py-1 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={bloques.includes(b)} onChange={() => alternar(b)} />
                <span className={"px-1.5 py-0.5 rounded border text-[11px] font-medium " + COLOR_BLOQUE[b]}>
                  {TITULO_BLOQUE_IYV[b][0].toUpperCase() + TITULO_BLOQUE_IYV[b].slice(1)}
                </span>
                <span className="ml-auto text-[11px] text-slate-400">{filasExpedientesIyV(filas, [b]).length}</span>
              </label>
            ))}
            <button type="button" disabled={!cantidad}
              onClick={() => { exportarExpedientes(hoja, filas, bloques); setAbierto(false); }}
              className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed">
              <Download size={14} /> Descargar {cantidad} expediente{cantidad !== 1 ? "s" : ""}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// Cuadro de Informática y Varios: la planilla del departamento, en cuatro
// solapas. El panel anterior (tarjetas de expedientes) sigue en el menú.
export default function PanelCuadroIyV({ sesion, mostrarToast }) {
  const puedeEditar = puedeEditarIyV(sesion);
  const [filas, setFilas] = useState(null);
  const [observaciones, setObservaciones] = useState([]);
  const [hoja, setHoja] = useState("servicios");
  const [f, setF] = useState(filtroVacio);
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(OPCIONES_POR_PAGINA[1]);
  const [ficha, setFicha] = useState(null); // null | "nueva" | id
  // Bloque de la ficha con que se abre (el de la columna tocada en la tabla).
  const [fichaBloque, setFichaBloque] = useState(null);
  // Solapa Análisis (la misma de Licitaciones), cruzada con Resoluciones
  // por N° de expediente: cómo terminó la convocatoria (si el cuadro no lo
  // tiene cargado) y los motivos de no adjudicación. Se piden al abrirla.
  const [enAnalisis, setEnAnalisis] = useState(false);
  // Solapa Presupuesto 2026: qué expedientes encuadran en cada título.
  const [enPresupuesto, setEnPresupuesto] = useState(false);
  // Solapa Avisos: los servicios vigentes por vencer.
  const [enAvisos, setEnAvisos] = useState(false);
  const [cruceRes, setCruceRes] = useState(null);
  const hoy = hoyLocalISO();

  useEffect(() => {
    if (!(enAnalisis || enPresupuesto) || cruceRes) return;
    fetch("/api/cuadro-iyv/resoluciones").then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(data => setCruceRes({ resoluciones: data?.resoluciones || {}, motivos: data?.motivos || {} }));
  }, [enAnalisis, enPresupuesto, cruceRes]);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const res = await fetch("/api/cuadro-iyv");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Error del servidor (" + res.status + ")");
        if (activo) { setFilas(data.filas || []); setObservaciones(data.observaciones || []); }
        // Después, los últimos movimientos que haya de más en Resoluciones.
        const sinc = await fetch("/api/cuadro-iyv/sincronizar", { method: "POST" }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        if (activo && sinc?.filas?.length) {
          const porId = new Map(sinc.filas.map(x => [x.id, x]));
          setFilas(prev => prev.map(x => porId.get(x.id) || x));
          mostrarToast(sinc.filas.length === 1 ? "Se completó 1 último movimiento desde Resoluciones" : "Se completaron " + sinc.filas.length + " últimos movimientos desde Resoluciones");
        }
      } catch (err) {
        if (activo) { setFilas([]); mostrarToast(err.message || "No se pudo cargar el cuadro"); }
      }
    })();
    return () => { activo = false; };
    // Solo al montar: mostrarToast cambia en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lista = filas || [];
  // Observaciones por clave (N° de expediente o bloque sin N°).
  const obsPorClave = useMemo(() => {
    const m = new Map();
    for (const o of observaciones) { if (!m.has(o.clave)) m.set(o.clave, []); m.get(o.clave).push(o); }
    return m;
  }, [observaciones]);
  const contrataciones = useMemo(() => (enAnalisis || enPresupuesto ? contratacionesIyV(lista) : []), [lista, enAnalisis, enPresupuesto]);
  const cruceAnalisis = useMemo(() => {
    if (!cruceRes) return {};
    const motivos = {}, resoluciones = {};
    for (const e of contrataciones) {
      const nums = String(e.exp).match(/\d{2}-\d{4,6}\/\d{4}/g) || [];
      const ms = unirMotivos(nums.flatMap(n => String(cruceRes.motivos[n] || "").split(";")));
      if (ms) motivos[e.id] = ms;
      const r = nums.map(n => cruceRes.resoluciones[n]).find(Boolean);
      if (r) resoluciones[e.id] = r;
    }
    return { motivos, resoluciones };
  }, [contrataciones, cruceRes]);
  const deLaHoja = useMemo(() => lista.filter(x => x.hoja === hoja), [lista, hoja]);
  // Servicios vigentes por vencer (ver avisosVencimientoIyV).
  const avisos = useMemo(() => avisosVencimientoIyV(lista, hoy), [lista, hoy]);
  // Avisos ya vistos (tocados) por este usuario en este navegador:
  // { id de la fila: fin }. El número de la solapa cuenta los que faltan ver.
  const claveVistos = "iyv-avisos-vistos:" + (sesion?.email || "");
  const [vistos, setVistos] = useState({});
  useEffect(() => {
    try { setVistos(JSON.parse(localStorage.getItem(claveVistos) || "{}") || {}); } catch { setVistos({}); }
  }, [claveVistos]);
  function marcarVistos(lista) {
    setVistos(prev => {
      const nuevos = { ...prev };
      for (const a of lista) nuevos[a.id] = a.fin;
      // Sin los de avisos que ya no están.
      const vigentes = new Set(avisos.map(a => a.id));
      for (const id of Object.keys(nuevos)) if (!vigentes.has(id)) delete nuevos[id];
      try { localStorage.setItem(claveVistos, JSON.stringify(nuevos)); } catch {}
      return nuevos;
    });
  }
  const sinVer = avisos.filter(a => !avisoVistoIyV(vistos, a));
  const def = HOJAS_IYV[hoja];
  const tieneGrupo = !!campoIyV(hoja, "grupo");
  const tieneSituacion = !!campoIyV(hoja, "estado");

  function set(campo, valor) { setF(prev => ({ ...prev, [campo]: valor })); setPagina(0); }
  function cambiarHoja(h) { setHoja(h); setEnAnalisis(false); setEnPresupuesto(false); setEnAvisos(false); setF(filtroVacio()); setPagina(0); }
  const hayFiltros = Object.entries(f).some(([k, v]) => v !== filtroVacio()[k]);

  const opciones = useMemo(() => {
    const de = (valores, base = []) => [...new Set([...base, ...valores.filter(Boolean)])].sort((a, b) => a.localeCompare(b));
    return {
      grupo: de(deLaHoja.map(x => x.datos.grupo)),
      tipoServicio: de(deLaHoja.map(x => x.datos.tipoServicio), TIPOS_IYV),
      agente: de(deLaHoja.map(x => x.datos.agente), AGENTES_IYV),
      sector: de(deLaHoja.flatMap(x => sectoresIyV(x.datos))),
      estado: de(deLaHoja.flatMap(x => estadosIyV(x.datos))),
      situacion: de(deLaHoja.map(x => x.datos.estado), SITUACIONES_IYV),
      anioMov: [...new Set(deLaHoja.map(x => ultimoMovIyV(x.datos).slice(0, 4)).filter(Boolean))].sort((a, b) => b.localeCompare(a)),
    };
  }, [deLaHoja]);

  const filtradas = useMemo(() => {
    const q = norm(expParaBuscar(f.texto));
    return deLaHoja.filter(x => {
      const d = x.datos;
      if (q && !norm(Object.values(d).join(" ") + " " + camposObsIyV(hoja).flatMap(c => (obsPorClave.get(claveObsIyV(d, x.id, c)) || []).map(o => o.texto)).join(" ")).includes(q)) return false;
      if (f.grupo && d.grupo !== f.grupo) return false;
      if (f.tipoServicio && d.tipoServicio !== f.tipoServicio) return false;
      if (f.agente && d.agente !== f.agente) return false;
      if (f.sector && !sectoresIyV(d).includes(f.sector)) return false;
      if (f.estado && !estadosIyV(d).includes(f.estado)) return false;
      if (f.situacion && d.estado !== f.situacion) return false;
      if (f.resolucion && !resolucionesIyV(d).includes(f.resolucion)) return false;
      if (f.anioMov && ultimoMovIyV(d).slice(0, 4) !== f.anioMov) return false;
      return true;
    });
  }, [deLaHoja, f, obsPorClave, hoja]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const filasPagina = filtradas.slice(paginaActual * porPagina, (paginaActual + 1) * porPagina);
  // Fuero y organismo de la ficha: se eligen de una lista (los fueros de
  // Resoluciones y los organismos de la app, más lo que ya esté cargado en
  // el cuadro), sin repetir mayúsculas / tildes, en orden alfabético.
  const listasFicha = useMemo(() => {
    const unir = (...listas) => {
      const vistos = new Map();
      for (const v of listas.flat()) {
        const t = String(v || "").trim();
        if (t && !vistos.has(norm(t))) vistos.set(norm(t), t);
      }
      return [...vistos.values()].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base", numeric: true }));
    };
    const cargados = k => lista.map(x => x.datos?.[k]);
    return { fuero: unir(FUEROS_RESOLUCIONES, cargados("fuero")), organismo: unir(ORGANISMOS, cargados("organismo")) };
  }, [lista]);
  const seleccionada = ficha && ficha !== "nueva" ? lista.find(x => x.id === ficha) : null;

  async function enviar(url, method, body) {
    let res;
    try {
      res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    } catch {
      return { error: "Sin conexión: no se guardó el cambio" };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || "No se pudo guardar" };
    return data;
  }

  async function guardar(datos) {
    const data = seleccionada
      ? await enviar("/api/cuadro-iyv/" + seleccionada.id, "PATCH", { datos })
      : await enviar("/api/cuadro-iyv", "POST", { hoja, datos });
    if (data.error) return data;
    setFilas(prev => (seleccionada ? prev.map(x => (x.id === data.fila.id ? data.fila : x)) : [...prev, data.fila]));
    if (data.observaciones) setObservaciones(data.observaciones);
    setFicha(null);
    mostrarToast(seleccionada ? "Cambios guardados" : "Fila cargada en " + def.etiqueta);
  }

  // Archivar el vigente o subir un bloque (ver la API): la ficha sigue
  // abierta con la fila actualizada; lo archivado se suma a Antecedentes.
  async function accionFila(body) {
    const data = await enviar("/api/cuadro-iyv/" + seleccionada.id, "POST", body);
    if (data.error) return data;
    setFilas(prev => [...prev.map(x => (x.id === data.fila.id ? data.fila : x)), ...(data.antecedente ? [data.antecedente] : [])]);
    if (data.observaciones) setObservaciones(data.observaciones);
    mostrarToast(body.accion === "archivarVigente" ? "Vigente archivado en Antecedentes"
      : "Pasó de " + TITULO_BLOQUE_IYV[body.desde] + " a " + TITULO_BLOQUE_IYV[body.hacia]);
    return data;
  }

  // Observaciones: se guardan al toque (no con "Guardar cambios").
  async function agregarObs(clave, texto) {
    const data = await enviar("/api/cuadro-iyv/observaciones", "POST", { clave, texto });
    if (data.error) return data;
    setObservaciones(prev => [...prev, data.observacion]);
    mostrarToast("Observación agregada");
    return data;
  }
  async function borrarObs(id) {
    const data = await enviar("/api/cuadro-iyv/observaciones?id=" + encodeURIComponent(id), "DELETE");
    if (data.error) { mostrarToast(data.error); return; }
    setObservaciones(prev => prev.filter(o => o.id !== id));
    mostrarToast("Observación borrada");
  }

  async function eliminar() {
    const data = await enviar("/api/cuadro-iyv/" + seleccionada.id, "DELETE");
    if (data.error) return data;
    setFilas(prev => prev.filter(x => x.id !== seleccionada.id));
    setFicha(null);
    mostrarToast("Fila eliminada");
  }

  if (filas === null) return <div className="py-16 text-center text-sm text-slate-500">Cargando el cuadro...</div>;

  const bloquesTabla = def.tabla.map(([id, claves]) => ({ bloque: def.bloques.find(b => b.id === id), claves }));
  const totalColumnas = bloquesTabla.reduce((n, b) => n + b.claves.length, 0);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Cuadro de Informática y Varios</h2>
        <p className="text-xs text-slate-500">Servicios, provisiones (con los servicios temporales) y antecedentes del departamento.</p>
      </div>

      <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
        {ORDEN_HOJAS_IYV.map(h => (
          <button key={h} type="button" onClick={() => cambiarHoja(h)}
            className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1.5 whitespace-nowrap " +
              (hoja === h && !enAnalisis && !enPresupuesto && !enAvisos ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {HOJAS_IYV[h].etiqueta}
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
              {lista.filter(x => x.hoja === h).length}
            </span>
          </button>
        ))}
        <button type="button" onClick={() => { setEnAvisos(true); setEnAnalisis(false); setEnPresupuesto(false); setF(filtroVacio()); setPagina(0); }}
          className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1.5 whitespace-nowrap " +
            (enAvisos ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
          <Bell size={13} /> Avisos
          {sinVer.length > 0 && (
            <span title={sinVer.length + " sin ver de " + avisos.length} className={"text-[10px] font-semibold px-1.5 py-0.5 rounded-full text-white tabular-nums " + (sinVer.some(a => a.dias < 0) ? "bg-red-600" : "bg-amber-500")}>
              {sinVer.length}
            </span>
          )}
        </button>
        {MOSTRAR_ANALISIS && <button type="button" onClick={() => { setEnAnalisis(true); setEnPresupuesto(false); setEnAvisos(false); setF(filtroVacio()); setPagina(0); }}
          className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors whitespace-nowrap " +
            (enAnalisis ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
          Análisis
        </button>}
        {MOSTRAR_PRESUPUESTO && <button type="button" onClick={() => { setEnPresupuesto(true); setEnAnalisis(false); setEnAvisos(false); setF(filtroVacio()); setPagina(0); }}
          className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors whitespace-nowrap " +
            (enPresupuesto ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
          Presupuesto {PRESUPUESTO_IYV.anio}
        </button>}
      </div>

      {enAvisos ? (
        <AvisosVencimiento avisos={avisos} vistos={vistos} onMarcarVistos={marcarVistos}
          onAbrir={a => { marcarVistos([a]); setFichaBloque("vigente"); setFicha(a.id); }} />
      ) : enPresupuesto ? (
        <PresupuestoBienesDeUso cuadro="iyv" presupuesto={PRESUPUESTO_IYV} conAntecedentes archivo="informatica-y-varios-presupuesto" lista={contrataciones} resolucionesDeResoluciones={cruceAnalisis.resoluciones} onAbrir={id => { setFichaBloque(null); setFicha(String(id).split(":")[0]); }} />
      ) : enAnalisis ? (
        <AnalisisLicitaciones lista={contrataciones} motivosResoluciones={cruceAnalisis.motivos} resolucionesDeResoluciones={cruceAnalisis.resoluciones}
          onAbrir={id => { setFichaBloque(null); setFicha(String(id).split(":")[0]); }}
          resoluciones={RESOLUCIONES_CONV_IYV} partidaDe={e => e.partida} esBienDeUso={e => !!PARTIDAS_INCISO_4[e.partida]}
          encuadres={ENCUADRES_IYV} etiquetaJurisdiccion="Fuero" archivo="informatica-y-varios-analisis" />
      ) : (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{def.etiqueta}</h3>
            <span className="text-[11px] text-slate-500">{filtradas.length} de {deLaHoja.length} fila{deLaHoja.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="flex items-center gap-3">
            {hayFiltros && (
              <button type="button" onClick={() => { setF(filtroVacio()); setPagina(0); }} className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900">
                <X size={12} /> Limpiar filtros
              </button>
            )}
            <button type="button" onClick={() => exportarExcel(hoja, filtradas, obsPorClave)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
              <Download size={14} /> Exportar a Excel
            </button>
            {campoIyV(hoja, "cExp") && <ExportarExpedientes hoja={hoja} filas={filtradas} />}
            {puedeEditar && (
              <button type="button" onClick={() => { setFichaBloque(null); setFicha("nueva"); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800">
                <Plus size={14} /> Cargar fila
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2 px-5 py-3 border-b border-slate-100">
          <div className="col-span-2 relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={f.texto} onChange={e => set("texto", e.target.value)} placeholder="Buscar exp., objeto, organismo, adjudicatario..." className={CLASE_INPUT + " pl-7"} />
          </div>
          {tieneGrupo && <FiltroColumna valor={f.grupo} etiqueta="Todos los grupos" opciones={opciones.grupo} onChange={v => set("grupo", v)} />}
          <FiltroColumna valor={f.tipoServicio} etiqueta="Informática y Varios" opciones={opciones.tipoServicio} onChange={v => set("tipoServicio", v)} />
          <FiltroColumna valor={f.agente} etiqueta="Todos los agentes" opciones={opciones.agente} onChange={v => set("agente", v)} />
          <FiltroColumna valor={f.sector} etiqueta="Todos los sectores" opciones={opciones.sector} onChange={v => set("sector", v)} />
          <FiltroColumna valor={f.estado} etiqueta="Todos los estados" opciones={opciones.estado} onChange={v => set("estado", v)} />
          <FiltroColumna valor={f.resolucion} etiqueta="Resolución conv.: todas" opciones={RESOLUCIONES_CONV_IYV} onChange={v => set("resolucion", v)} />
          {tieneSituacion && <FiltroColumna valor={f.situacion} etiqueta="Tramitando y finalizados" opciones={opciones.situacion} onChange={v => set("situacion", v)} />}
          <FiltroColumna valor={f.anioMov} etiqueta="Último mov.: todos" opciones={opciones.anioMov} onChange={v => set("anioMov", v)} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1500px]">
            <thead>
              <tr className="text-left text-[10px] font-semibold uppercase tracking-wide">
                {bloquesTabla.map(({ bloque, claves }, i) => (
                  <th key={bloque.id} colSpan={claves.length}
                    className={"px-3 py-1.5 border-b " + (i > 0 ? "border-l " : "") + (COLOR_BLOQUE[bloque.id] || "bg-slate-50 text-slate-500 border-slate-100")}>
                    {bloque.titulo}
                  </th>
                ))}
              </tr>
              <tr className="text-left border-b border-slate-100 bg-slate-50/40 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                {bloquesTabla.map(({ bloque, claves }, i) => claves.map((k, j) => (
                  <th key={k} className={"py-2 px-3 " + (i > 0 && j === 0 ? "border-l border-slate-100" : "")}>{campoIyV(hoja, k).label}</th>
                )))}
              </tr>
            </thead>
            <tbody>
              {filtradas.length === 0 ? (
                <tr><td colSpan={totalColumnas} className="py-10 text-center text-sm text-slate-500">No hay filas con esos filtros.</td></tr>
              ) : filasPagina.map((x, i) => {
                const d = x.datos;
                // Un grupo nuevo (otro código) arranca con una línea más marcada.
                const nuevoGrupo = tieneGrupo && i > 0 && d.grupo !== filasPagina[i - 1].datos.grupo;
                return (
                  <tr key={x.id} onClick={() => { setFichaBloque(null); setFicha(x.id); }}
                    className={"border-b hover:bg-slate-50/60 cursor-pointer align-top text-xs text-slate-700 " + (nuevoGrupo ? "border-t-2 border-t-slate-300 " : "") + "border-slate-50"}>
                    {bloquesTabla.map(({ bloque, claves }, bi) => claves.map((k, j) => {
                      const campo = campoIyV(hoja, k);
                      const valor = d[k];
                      return (
                        <td key={k} onClick={e => { e.stopPropagation(); setFichaBloque(bloque.id); setFicha(x.id); }} className={"py-2 px-3 " + (bi > 0 && j === 0 ? "border-l border-slate-100 " : "") + (campo.exp ? "whitespace-nowrap" : "")}>
                          <span title={valor || ""} className={(campo.exp ? "font-mono font-semibold text-slate-900 " : "") + (k === "objeto" ? "line-clamp-2 min-w-[180px] " : "line-clamp-2 ")}>
                            {valor || "-"}
                          </span>
                          {CON_DIAS.includes(k) && <EtiquetaDias dias={diasHasta(valor, hoy)} />}
                          {RESOLUCION_DE_EXP_IYV[k] && <EtiquetaResolucion valor={d[RESOLUCION_DE_EXP_IYV[k]]} />}
                          {RESOLUCION_DE_EXP_IYV[k] && esFrenado(d[RESOLUCION_DE_EXP_IYV[k]]) && (
                            <span className="block mt-0.5 text-[10px] text-yellow-900 whitespace-normal">{textoFrenado(...FRENADO_DE_EXP_IYV[k].map(x => d[x]), hoy)}</span>
                          )}
                        </td>
                      );
                    }))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Paginacion total={filtradas.length} pagina={paginaActual} porPagina={porPagina}
          onPagina={setPagina} onPorPagina={n => { setPorPagina(n); setPagina(0); }} />
      </div>
      )}

      {ficha && (
        <FichaFila
          key={ficha}
          bloqueInicial={fichaBloque}
          hoja={seleccionada?.hoja || hoja}
          inicial={seleccionada}
          puedeEditar={puedeEditar}
          puedeEliminar={puedeEliminarIyV(sesion)}
          onCerrar={() => setFicha(null)}
          onGuardar={guardar}
          onEliminar={eliminar}
          onAccion={seleccionada?.hoja === "servicios" ? accionFila : null}
          obsPorClave={obsPorClave}
          listas={listasFicha}
          onAgregarObs={agregarObs}
          onBorrarObs={borrarObs}
        />
      )}
    </div>
  );
}

// Ficha de una fila: sus campos por bloque (editables para el
// departamento) y el historial de cambios.
function FichaFila({ hoja, bloqueInicial, listas = {}, inicial, puedeEditar, puedeEliminar, onCerrar, onGuardar, onEliminar, onAccion, obsPorClave, onAgregarObs, onBorrarObs }) {
  const def = HOJAS_IYV[hoja];
  const [d, setD] = useState(() => ({ ...(inicial?.datos || {}) }));
  const [solapa, setSolapa] = useState("datos");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  // null | "eliminar" | "archivar" | { desde, hacia } (subir un bloque)
  const [confirmar, setConfirmar] = useState(null);
  // Adjudicatario del vigente recién archivado (para una prórroga que sube).
  const [adjudicatarioArchivado, setAdjudicatarioArchivado] = useState("");
  // Tras archivar o subir un bloque, la fila cambia: se muestra como quedó.
  useEffect(() => { if (inicial) setD({ ...(inicial.datos || {}) }); }, [inicial?.actualizadoEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const historial = [...(inicial?.movimientos || [])].reverse();
  const hoy = hoyLocalISO();
  // Al pasar a Demorado, "Demorado desde" arranca en hoy (se puede cambiar).
  const set = (k, v) => setD(prev => {
    const nuevo = { ...prev, [k]: v };
    const desde = esFrenado(v) && camposDeHoja(hoja).find(x => x.frenado === k && x.fecha);
    if (desde && !nuevo[desde.k]) nuevo[desde.k] = hoyLocalISO().split("-").reverse().join("/");
    return nuevo;
  });

  async function correr(accion) {
    setGuardando(true); setError("");
    const r = await accion();
    setGuardando(false);
    if (r?.error) setError(r.error);
  }
  // Solo los campos que cambiaron (vacío = borrar).
  function guardar() {
    const antes = inicial?.datos || {};
    const cambios = Object.fromEntries(camposDeHoja(hoja).map(c => c.k).filter(k => (d[k] || "") !== (antes[k] || "")).map(k => [k, d[k] || ""]));
    if (inicial && !Object.keys(cambios).length) { onCerrar(); return; }
    correr(() => onGuardar(inicial ? cambios : d));
  }

  const hayCambios = !!inicial && camposDeHoja(hoja).some(c => (d[c.k] || "") !== (inicial.datos?.[c.k] || ""));
  const subida = inicial && onAccion && puedeEditar ? siguienteSubidaIyV(inicial.datos || {}) : null;
  // Archivar o subir: con cambios sin guardar, primero hay que guardarlos.
  // Después de cada paso se propone el siguiente (continuidad → vigente,
  // renovación → continuidad...).
  function pedir(paso) {
    if (hayCambios) { setError("Guardá o cancelá los cambios antes de archivar o pasar bloques"); return; }
    setError(""); setConfirmar(paso);
  }
  async function hacer(body) {
    setGuardando(true); setError("");
    const r = await onAccion(body);
    setGuardando(false);
    if (r?.error) { setError(r.error); return; }
    if (r.antecedente) setAdjudicatarioArchivado(r.antecedente.datos?.adjudicatario || "");
    setConfirmar(siguienteSubidaIyV(r.fila.datos || {}));
  }
  const textoConfirmar = confirmar === "eliminar" ? "¿Eliminar esta fila y su historial? No se puede deshacer."
    : confirmar === "archivar" ? "¿Archivar el vigente (" + (expDeBloqueIyV(inicial?.datos, "vigente") || "sin N°") + ") en Antecedentes? Pasa con los datos del servicio; acá el vigente queda vacío."
      : confirmar ? "¿Pasar el exp. de " + TITULO_BLOQUE_IYV[confirmar.desde] + " (" + (expDeBloqueIyV(inicial?.datos, confirmar.desde) || "sin N°") + ") a " + TITULO_BLOQUE_IYV[confirmar.hacia] + "?" : "";

  const titulo = inicial ? (d.exp || d.rExp || d.cExp || "Sin N° de expediente") : "Cargar fila en " + def.etiqueta;

  // Servicios y Antecedentes: un bloque a la vez (servicio, vigente,
  // continuidad, renovación), elegido en la barra de arriba.
  const conBloques = def.bloques.some(b => COLOR_BLOQUE[b.id]);
  const [bloque, setBloque] = useState(def.bloques.some(b => b.id === bloqueInicial) ? bloqueInicial : def.bloques[0].id);
  const bloqueVisible = def.bloques.find(b => b.id === bloque) || def.bloques[0];
  const bloqueConCambios = b => !!inicial && b.campos.some(c => (d[c.k] || "") !== (inicial.datos?.[c.k] || ""));

  // Pasos cerrados (por bloque y tema); todos arrancan abiertos.
  const [cerrados, setCerrados] = useState({});
  const pasoDe = (clave, numero, resumen) => ({
    numero, resumen, abierto: !cerrados[clave],
    onAlternar: () => setCerrados(c => ({ ...c, [clave]: !c[clave] })),
  });

  // Un campo de la ficha, como en los formularios de Resoluciones: una
  // pregunta y, abajo, botones, calendario o un cuadro para escribir.
  const campoUI = campo => {
    // Campos condicionales (demorado en / desde): solo si corresponden
    // o si ya tienen algo cargado.
    if (campo.si && !campo.si(d) && !d[campo.k]) return null;
    if (campo.partida) return null;
    const v = d[campo.k] || "";
    const pregunta = preguntaDe(campo);
    const extras = (
      <>
        {CON_DIAS.includes(campo.k) && <EtiquetaDias dias={diasHasta(v, hoy)} />}
        {campo.inicioReal && <EtiquetaDemoraInicio estimado={v} real={d[campo.inicioReal]} />}
      </>
    );
    if (campo.atraso) {
      return (
        <MotivosAtraso key={campo.k} label={pregunta} valor={v} onChange={x => set(campo.k, x)} puedeEditar={puedeEditar}
          meses={mesesDeAtrasoIyV(d[campo.atraso.estimado], d[campo.atraso.real], hoy)} />
      );
    }
    if (campo.historial) {
      return (
        <div key={campo.k} className="md:col-span-2">
          <HistorialObs
            exp={inicial?.datos?.[campo.historial] || ""}
            clave={inicial ? claveObsIyV(inicial.datos, inicial.id, campo) : null}
            expCambiado={!!inicial && (d[campo.historial] || "") !== (inicial.datos?.[campo.historial] || "")}
            lista={inicial ? obsPorClave.get(claveObsIyV(inicial.datos, inicial.id, campo)) || [] : []}
            puedeEditar={puedeEditar} puedeEliminar={puedeEliminar}
            onAgregar={onAgregarObs} onBorrar={onBorrarObs}
          />
        </div>
      );
    }
    // Orden de compra en un encuadre que no la lleva: leyenda (y lo que tenga cargado).
    if (campo.ordenCompra && noLlevaOrdenCompra(d[campo.ordenCompra])) {
      return (
        <Campo key={campo.k} pregunta={pregunta} ayuda={v ? NO_LLEVA_OC : null}>
          <p className={"text-base py-2 " + (v ? "text-slate-900" : "text-slate-500")}>{v || NO_LLEVA_OC}</p>
        </Campo>
      );
    }
    if (!puedeEditar) {
      return (
        <div key={campo.k} className={"min-w-0" + (campo.largo ? " md:col-span-2" : "")}>
          <p className="text-xs font-medium text-slate-500">{pregunta}</p>
          <p className={"mt-0.5 text-base text-slate-900 break-words whitespace-pre-line" + (campo.exp ? " font-mono" : "")}>{campo.prorroga && v ? textoProrroga(v) : campo.apertura && v ? textoApertura(v) : v || <span className="text-slate-400">Sin cargar</span>}</p>
          {extras}
          {campo.resolucion && <EtiquetaResolucion valor={v} />}
        </div>
      );
    }
    // Apertura: el día en el calendario y la hora. Si lo cargado no tiene
    // ese formato, se puede escribir.
    if (campo.apertura) {
      const ap = leerApertura(v);
      if (ap) {
        return (
          <Campo key={campo.k} pregunta={pregunta} ancho>
            <div className="flex flex-wrap items-start gap-3">
              <ElegirDia valor={aISO(ap.fecha)} onChange={x => set(campo.k, unirApertura(deISO(x), ap.hora))} />
              <label className="flex items-center gap-2 text-sm text-slate-600">
                Hora
                <input type="time" value={ap.hora} disabled={!ap.fecha} onChange={e => set(campo.k, unirApertura(ap.fecha, e.target.value))}
                  className="text-base border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-slate-800 disabled:opacity-50" />
              </label>
            </div>
          </Campo>
        );
      }
      return (
        <Campo key={campo.k} pregunta={pregunta} ayuda="No es una fecha y hora (dd/mm/aaaa hh:mm): borralo para elegirla en el calendario.">
          <Entrada valor={v} onChange={x => set(campo.k, x)} />
        </Campo>
      );
    }
    // Prórroga: un check y, si tiene, cuántos meses.
    if (campo.prorroga) {
      const tiene = tieneProrrogaIyV(v);
      return (
        <div key={campo.k} className="md:col-span-2 space-y-2">
          <label className="inline-flex items-center gap-2.5 min-h-[40px] text-base font-medium text-slate-900 cursor-pointer">
            <input type="checkbox" checked={tiene} onChange={e => set(campo.k, e.target.checked ? "Sí" : "")} className="w-5 h-5 accent-slate-900 cursor-pointer" />
            Tiene prórroga
          </label>
          {tiene && (
            <Campo pregunta="¿Cuántos meses de prórroga?">
              <ElegirDeLista opciones={PRORROGA_MESES_IYV} etiqueta={o => o + " meses"} valor={v === "Sí" ? "" : v}
                onChange={x => set(campo.k, x || "Sí")} otro="Otra cantidad" />
            </Campo>
          )}
        </div>
      );
    }
    // ¿Va a CAF?: un check ("Sí" o vacío).
    if (campo.check) {
      return (
        <div key={campo.k} className="md:col-span-2">
          <label className="inline-flex items-center gap-2.5 min-h-[40px] text-base font-medium text-slate-900 cursor-pointer">
            <input type="checkbox" checked={v === "Sí"} onChange={e => set(campo.k, e.target.checked ? "Sí" : "")} className="w-5 h-5 accent-slate-900 cursor-pointer" />
            {pregunta.replace(/[¿?]/g, "")}
          </label>
        </div>
      );
    }
    if (campo.largo) {
      return (
        <Campo key={campo.k} pregunta={pregunta} ancho>
          <textarea value={v} onChange={e => set(campo.k, e.target.value)} rows={3} className={CLASE_ENTRADA + " resize-y"} />
        </Campo>
      );
    }
    // Fuero y organismo: de la lista del cuadro (ver listasFicha).
    const deLista = campo.opciones || listas[campo.k];
    if (deLista) {
      const opciones = [...deLista, ...(v && !deLista.includes(v) ? [v] : [])];
      if (campo.resolucion) {
        return (
          <Campo key={campo.k} pregunta={pregunta} ancho>
            <ElegirDeLista opciones={opciones} valor={v} onChange={x => set(campo.k, x)} vacio="Sin definir" />
          </Campo>
        );
      }
      // Listas largas (sectores): desplegable que se puede escribir para buscar.
      if (deLista.length > 20) {
        return (
          <Campo key={campo.k} pregunta={pregunta} ayuda="Tocá para ver la lista, o escribí una parte para buscar.">
            <CampoOpciones grande value={v} onChange={x => set(campo.k, x)} opciones={deLista} placeholder="Elegí o escribí" />
          </Campo>
        );
      }
      return (
        <Campo key={campo.k} pregunta={pregunta} ancho>
          {/* Informática o Varios: solo esas dos, sin "Otro". */}
          <ElegirDeLista opciones={campo.opciones} valor={v} onChange={x => set(campo.k, x)} otro={SIN_OTRO.includes(campo.k) ? undefined : "Otro"} />
        </Campo>
      );
    }
    // Fechas (se guardan dd/mm/aaaa): calendario con "Hoy". Si lo cargado no
    // es una fecha, se puede escribir.
    if (esCampoFecha(campo) && (!v || RE_FECHA.test(v.trim()))) {
      return (
        <Campo key={campo.k} pregunta={pregunta}>
          <ElegirDia valor={aISO(v)} onChange={x => set(campo.k, deISO(x))} />
          {extras}
        </Campo>
      );
    }
    return (
      <Campo key={campo.k} pregunta={pregunta} ayuda={esCampoFecha(campo) ? "No es una fecha dd/mm/aaaa: borralo para elegir el día en el calendario." : null}>
        <Entrada valor={v} onChange={x => set(campo.k, x)} mono={campo.exp} ejemplo={campo.exp ? "13-05999/2025" : null} />
        {extras}
      </Campo>
    );
  };

  // Los pasos de un bloque: el servicio (y los de Provisiones) en uno; el
  // vigente, la continuidad y la renovación, uno por tema.
  const visiblesDe = b => {
    const vacio = !!COLOR_BLOQUE[b.id] && bloqueVacioIyV(d, b.id);
    return b.campos.filter(c => !c.partida && !(c.si && !c.si(d) && !d[c.k]) && (puedeEditar || d[c.k] || (c.historial && !vacio)));
  };
  const resumenDe = campos => campos.filter(c => !c.historial && !c.atraso && d[c.k]).slice(0, 4).map(c => d[c.k]).join(" · ");
  const pasosDeBloque = (b, desde = 1) => {
    const visibles = visiblesDe(b);
    const grupos = COLOR_BLOQUE[b.id]
      ? GRUPOS_BLOQUE.map(g => ({ ...g, campos: visibles.filter(c => grupoDeCampo(c.k) === g.id) })).filter(g => g.campos.length)
      : [{ id: "todo", titulo: b.titulo, campos: visibles }];
    return grupos.map((g, i) => (
      <Paso key={b.id + ":" + g.id} {...pasoDe(b.id + ":" + g.id, desde + i, g.id === "obs" ? null : resumenDe(g.campos))} titulo={g.titulo}>
        {g.campos.map(campoUI)}
      </Paso>
    ));
  };
  // Provisiones: todos los bloques, numerados de corrido.
  let numero = 1;
  const pasosSinBloques = () => def.bloques.flatMap(b => { const p = pasosDeBloque(b, numero); numero += p.length; return p; });

  const textoBoton = "px-4 py-2.5 rounded-lg text-sm font-medium";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={guardando ? undefined : onCerrar} />
      {/* Alto fijo: no salta al cambiar de solapa o de bloque. */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[min(92vh,860px)] flex flex-col overflow-hidden">
        <div className="px-6 pt-4 border-b border-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                {inicial ? <>Expediente <span className="font-mono">{titulo}</span></> : titulo}
              </h2>
              <p className="text-xs text-slate-500 truncate" title={d.objeto || ""}>{[d.grupo, d.organismo, d.objeto].filter(Boolean).join(" · ") || def.etiqueta}</p>
              {inicial && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {[d.tipoServicio, d.agente && "Agente " + d.agente, d.estado].filter(Boolean).map(t => (
                    <span key={t} className="text-[11px] font-medium px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-700">{t}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {inicial && puedeEliminar && (
                <button onClick={() => setConfirmar("eliminar")} title="Eliminar" className="p-1.5 rounded-md hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
              )}
              <button onClick={onCerrar} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"><X size={18} /></button>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-3">
            {[{ id: "datos", etiqueta: "Carga de datos" }, inicial && { id: "historial", etiqueta: "Historial de cambios (" + historial.length + ")" }].filter(Boolean).map(t => (
              <button key={t.id} type="button" onClick={() => setSolapa(t.id)}
                className={"px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors " +
                  (solapa === t.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
                {t.etiqueta}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {solapa === "datos" ? (
            <>
              {puedeEditar && <p className="text-sm text-slate-600">Completá lo que sepas; lo demás se puede cargar después. Tocá cada paso para abrirlo o cerrarlo.</p>}
              {conBloques ? (
                <>
                  <NavBloques bloques={def.bloques} elegido={bloqueVisible.id} onElegir={setBloque} d={d} conCambios={bloqueConCambios} />
                  <ResumenBloque bloque={bloqueVisible} d={d} puedeEditar={puedeEditar} hoy={hoy} />
                  {pasosDeBloque(bloqueVisible)}
                </>
              ) : pasosSinBloques()}
            </>
          ) : historial.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay cambios registrados.</p> : (
            <section className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Lo que cambió en esta fila ({historial.length})</h3>
              <ol className="relative border-l border-slate-200 ml-1.5 space-y-4">
                {historial.map(m => (
                  <li key={m.id} className="pl-5 relative">
                    <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white bg-slate-800" />
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <span className="font-medium text-slate-700">{fmtFecha(String(m.fecha).slice(0, 10))}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{m.campo}</span>
                      <span className="ml-auto">{m.usuario}</span>
                    </div>
                    <p className="mt-1 text-sm flex flex-wrap items-center gap-1.5">
                      {m.anterior && (<><span className="text-slate-500 line-through whitespace-pre-line">{m.anterior}</span><ArrowRight size={13} className="text-slate-400" /></>)}
                      <span className="font-medium text-slate-900 whitespace-pre-line">{m.valor}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {confirmar && (
          <div className={"mx-6 mb-3 flex items-center justify-between gap-3 rounded-lg px-4 py-3 border " +
            (confirmar === "eliminar" ? "bg-red-50 border-red-200" : "bg-sky-50 border-sky-200")}>
            <p className={"text-sm " + (confirmar === "eliminar" ? "text-red-800" : "text-sky-900")}>{textoConfirmar}</p>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setConfirmar(null)} disabled={guardando} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium">
                {typeof confirmar === "object" ? "No" : "Cancelar"}
              </button>
              <button disabled={guardando}
                onClick={() => (confirmar === "eliminar" ? correr(onEliminar)
                  : confirmar === "archivar" ? hacer({ accion: "archivarVigente" })
                    : hacer({ accion: "subirBloque", desde: confirmar.desde, hacia: confirmar.hacia, adjudicatario: adjudicatarioArchivado }))}
                className={"px-3 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-50 " +
                  (confirmar === "eliminar" ? "bg-red-700 hover:bg-red-800" : "bg-slate-900 hover:bg-slate-800")}>
                {guardando ? "..." : confirmar === "eliminar" ? "Eliminar definitivamente" : confirmar === "archivar" ? "Archivar vigente" : "Sí, pasar"}
              </button>
            </div>
          </div>
        )}

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {solapa === "datos" && inicial && puedeEditar && onAccion && (
              <>
                {!bloqueVacioIyV(inicial.datos, "vigente") && (
                  <button onClick={() => pedir("archivar")} disabled={guardando}
                    className={"flex items-center gap-1.5 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 " + textoBoton}>
                    <Archive size={15} /> Archivar vigente
                  </button>
                )}
                {subida && (
                  <button onClick={() => pedir(subida)} disabled={guardando}
                    className={"flex items-center gap-1.5 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 " + textoBoton}>
                    <ArrowUp size={15} /> Pasar {TITULO_BLOQUE_IYV[subida.desde]} a {TITULO_BLOQUE_IYV[subida.hacia]}
                  </button>
                )}
              </>
            )}
            {error && <p className="text-sm font-medium text-red-700">{error}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onCerrar} disabled={guardando} className={"border border-slate-300 bg-white hover:bg-slate-50 " + textoBoton}>
              {puedeEditar ? "Cancelar sin guardar" : "Cerrar"}
            </button>
            {puedeEditar && (
              <button onClick={guardar} disabled={guardando} className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50">
                {guardando ? "Guardando..." : inicial ? "Guardar cambios" : "Cargar fila"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Apertura: "dd/mm/aaaa hh:mm" (la hora puede faltar). null si lo cargado
// no tiene ese formato.
const RE_APERTURA = /^(\d{1,2}\/\d{1,2}\/\d{4})?(?:\s*(\d{1,2}:\d{2}))?$/;
function leerApertura(v) {
  const m = RE_APERTURA.exec(String(v || "").trim());
  return m ? { fecha: m[1] || "", hora: m[2] ? m[2].padStart(5, "0") : "" } : null;
}
const unirApertura = (fecha, hora) => (fecha ? (hora ? fecha + " " + hora : fecha) : "");
function textoApertura(v) {
  const ap = leerApertura(v);
  return ap?.fecha ? ap.fecha + (ap.hora ? " a las " + ap.hora + " hs" : "") : v;
}

// Prórroga como texto: "12 meses", "Tiene prórroga" (sin meses), "No tiene".
function textoProrroga(v) {
  if (!tieneProrrogaIyV(v)) return "No tiene";
  if (v === "Sí") return "Tiene prórroga (sin cargar los meses)";
  return /^\d+$/.test(v.trim()) ? v.trim() + " meses" : v;
}

// Solapa Avisos: los servicios vigentes que hay que renovar (un año antes
// del fin si es licitación pública, 8 meses antes el resto; el fin cuenta
// la prórroga), primero los ya vencidos. Los que tienen la renovación
// cargada no aparecen. Tocar uno abre su ficha en el vigente y lo marca como
// visto (deja de contar en el número de la solapa).
// Filtros de la solapa Avisos.
const FILTRO_AVISOS = { texto: "", contratacion: "", tipoServicio: "", agente: "", visto: "" };
const CONTRATACION_AVISOS = ["Licitación pública", "Otras contrataciones"];
const VISTO_AVISOS = ["Sin ver", "Vistos"];

function AvisosVencimiento({ avisos: todos, vistos, onMarcarVistos, onAbrir }) {
  const [f, setF] = useState(FILTRO_AVISOS);
  // Grupos desplegados (los dos arrancan abiertos).
  const [cerrados, setCerrados] = useState({});
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));
  const hayFiltros = Object.values(f).some(Boolean);
  const opcionesDe = (k, base = []) => [...new Set([...base, ...todos.map(a => a[k]).filter(Boolean)])].sort((a, b) => a.localeCompare(b));
  const avisos = todos.filter(a => {
    if (f.texto) {
      const q = norm(f.texto), qExp = expParaBuscar(f.texto);
      const enTexto = [a.exp, a.objeto, a.organismo, a.contratacion].some(x => norm(x).includes(q));
      const enExp = qExp && expParaBuscar(a.exp).includes(qExp);
      if (!enTexto && !enExp) return false;
    }
    if (f.contratacion && a.publica !== (f.contratacion === CONTRATACION_AVISOS[0])) return false;
    if (f.tipoServicio && a.tipoServicio !== f.tipoServicio) return false;
    if (f.agente && a.agente !== f.agente) return false;
    if (f.visto && avisoVistoIyV(vistos, a) !== (f.visto === VISTO_AVISOS[1])) return false;
    return true;
  });
  const vencidos = avisos.filter(a => a.dias < 0);
  const porVencer = avisos.filter(a => a.dias >= 0);
  const grupo = (id, titulo, lista, color) => lista.length > 0 && (
    <div>
      <button type="button" onClick={() => setCerrados(c => ({ ...c, [id]: !c[id] }))} aria-expanded={!cerrados[id]}
        className={"w-full flex items-center gap-1.5 px-5 py-2 border-b text-left text-[11px] font-semibold uppercase tracking-wide hover:brightness-95 " + color}>
        {cerrados[id] ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        {titulo} ({lista.length})
      </button>
      {!cerrados[id] && <ul>
        {lista.map(a => {
          const visto = avisoVistoIyV(vistos, a);
          return (
          <li key={a.id} onClick={() => onAbrir(a)} title="Ver la ficha"
            className={"px-5 py-3 border-b border-slate-100 last:border-0 cursor-pointer flex flex-wrap items-start gap-x-6 gap-y-1 " + (visto ? "opacity-60 hover:opacity-100 hover:bg-slate-50" : "bg-amber-50/30 hover:bg-slate-50")}>
            <div className="min-w-0 flex-1 basis-80">
              <div className="flex items-center gap-2 flex-wrap">
                {!visto && <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" title="Sin ver" />}
                <span className="font-mono text-sm font-semibold text-slate-900">{a.exp || "Sin N° de expediente"}</span>
                <span className={"text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border " + (a.publica ? "border-violet-300 bg-violet-50 text-violet-800" : "border-slate-300 bg-slate-50 text-slate-600")}>
                  {a.publica ? "Pública: aviso 1 año antes" : "Aviso 8 meses antes"}
                </span>
              </div>
              {(a.organismo || a.objeto) && <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{[a.organismo, a.objeto].filter(Boolean).join(" · ")}</p>}
              {a.contratacion && <p className="text-[11px] text-slate-500 mt-0.5">{a.contratacion}</p>}
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm text-slate-900">{a.dias < 0 ? "Venció" : "Vence"} el <span className="font-medium">{fmtFecha(a.fin)}</span></p>
              <p className="text-[11px] text-slate-500">
                {a.prorroga ? "Vencimiento " + fmtFecha(a.vence) + " + " + a.prorroga + " meses de prórroga"
                  : a.conProrroga ? "Tiene prórroga sin los meses cargados" : "Sin prórroga"}
              </p>
              <span className="inline-block [&>span]:ml-auto"><EtiquetaDias dias={a.dias} /></span>
            </div>
          </li>
          );
        })}
      </ul>}
    </div>
  );
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/60">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Servicios vigentes por vencer</h3>
            <p className="text-[11px] text-slate-500">
              Licitación pública: se avisa un año antes del fin. El resto de las contrataciones: 8 meses antes. Con prórroga, el fin es el vencimiento más los meses de prórroga. Los que ya tienen la renovación cargada no aparecen.
            </p>
          </div>
          {todos.some(a => !avisoVistoIyV(vistos, a)) && (
            <button type="button" onClick={() => onMarcarVistos(todos)} className="shrink-0 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50">
              Marcar todos como vistos
            </button>
          )}
        </div>
      </div>
      {todos.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 px-5 py-3 border-b border-slate-100 items-center">
          <div className="col-span-2 relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={f.texto} onChange={e => set("texto", e.target.value)} placeholder="Buscar exp., objeto, organismo..." className={CLASE_INPUT + " pl-7"} />
          </div>
          <FiltroColumna valor={f.contratacion} etiqueta="Todas las contrataciones" opciones={CONTRATACION_AVISOS} onChange={v => set("contratacion", v)} />
          <FiltroColumna valor={f.tipoServicio} etiqueta="Informática y Varios" opciones={opcionesDe("tipoServicio", TIPOS_IYV)} onChange={v => set("tipoServicio", v)} />
          <FiltroColumna valor={f.agente} etiqueta="Todos los agentes" opciones={opcionesDe("agente", AGENTES_IYV)} onChange={v => set("agente", v)} />
          <FiltroColumna valor={f.visto} etiqueta="Vistos y sin ver" opciones={VISTO_AVISOS} onChange={v => set("visto", v)} />
          {hayFiltros && (
            <div className="col-span-2 md:col-span-6 flex items-center justify-between text-[11px] text-slate-500">
              <span>{avisos.length} de {todos.length} avisos</span>
              <button type="button" onClick={() => setF(FILTRO_AVISOS)} className="flex items-center gap-1 font-medium hover:text-slate-900">
                <X size={12} /> Limpiar filtros
              </button>
            </div>
          )}
        </div>
      )}
      {todos.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No hay servicios para renovar por ahora.</p>
      ) : avisos.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No hay avisos con esos filtros.</p>
      ) : (
        <>
          {grupo("vencidos", "Ya vencidos", vencidos, "bg-red-50 text-red-800 border-red-100")}
          {grupo("porVencer", "Por vencer", porVencer, "bg-amber-50 text-amber-800 border-amber-100")}
        </>
      )}
    </div>
  );
}

// Barra de bloques de la ficha (Servicio, Vigente, Continuidad,
// Renovación): cada uno con su N° de expediente (o "Vacío") y un aviso si
// tiene cambios sin guardar.
const PUNTO_BLOQUE = { vigente: "bg-emerald-500", continuidad: "bg-amber-500", renovacion: "bg-sky-500" };
const fondoBloque = id => (COLOR_BLOQUE[id] || "").split(" ").filter(c => c.startsWith("bg-")).join(" ");

function NavBloques({ bloques, elegido, onElegir, d, conCambios }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {bloques.map(b => {
        const deContratacion = !!COLOR_BLOQUE[b.id];
        const activo = b.id === elegido;
        const vacio = deContratacion && bloqueVacioIyV(d, b.id);
        const exp = deContratacion ? expDeBloqueIyV(d, b.id) : "";
        const sub = deContratacion ? (exp || (vacio ? "Vacío" : "Sin N° de expediente")) : [d.tipoServicio, d.agente].filter(Boolean).join(" · ") || "Datos generales";
        return (
          <button key={b.id} type="button" onClick={() => onElegir(b.id)} aria-pressed={activo}
            className={"text-left rounded-xl border px-3.5 py-2.5 transition-colors " +
              (activo ? "ring-2 ring-slate-900 border-transparent " + (fondoBloque(b.id) || "bg-slate-50") : "bg-white border-slate-200 hover:border-slate-400")}>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <span className={"w-2.5 h-2.5 rounded-full shrink-0 " + (PUNTO_BLOQUE[b.id] || "bg-slate-400")} />
              {b.titulo}
              {conCambios(b) && <span className="ml-auto text-[10px] font-medium text-amber-700" title="Tiene cambios sin guardar">● sin guardar</span>}
            </span>
            <span className={"block mt-0.5 text-sm truncate " + (vacio ? "text-slate-400 italic" : exp ? "text-slate-700 font-mono" : "text-slate-600")}>{sub}</span>
          </button>
        );
      })}
    </div>
  );
}

// Los campos de vigente, continuidad y renovación, agrupados por tema (la
// clave sin el prefijo "c" / "r" del bloque).
const GRUPOS_BLOQUE = [
  { id: "contratacion", titulo: "La contratación" },
  { id: "plazos", titulo: "Plazos", claves: ["apertura", "inicio", "vencimiento", "inicioEstimado", "vencimientoEstimado", "motivosAtraso", "prorrogaMeses", "caratularRenovacion", "caratularProrroga"] },
  { id: "tramite", titulo: "Dónde está y cómo sigue", claves: ["ultimoMov", "sector", "estadoConvocatoria", "resolucion", "frenadoDonde", "frenadoDesde"] },
  { id: "obs", titulo: "Observaciones", claves: ["observaciones"] },
];
const conceptoDeClave = k => { const x = k.replace(/^[cr](?=[A-Z])/, ""); return x[0].toLowerCase() + x.slice(1); };
const grupoDeCampo = k => (GRUPOS_BLOQUE.find(g => g.claves?.includes(conceptoDeClave(k))) || GRUPOS_BLOQUE[0]).id;

// Campos que se eligen solo de su lista (sin el botón "Otro").
const SIN_OTRO = ["tipoServicio"];

// La pregunta de cada campo (por concepto); si no tiene, su etiqueta.
const PREGUNTAS = {
  exp: "N° de expediente", caf: "¿Va a CAF?", apertura: "¿Qué día y a qué hora es la apertura?", tipoServicio: "¿Es de Informática o de Varios?", agente: "Agente asignado",
  grupo: "Grupo (código)", contratacion: "¿Cómo se contrata?", inicio: "¿Qué día empieza?", vencimiento: "¿Qué día vence?",
  inicioEstimado: "¿Qué día se estima que empieza?", vencimientoEstimado: "¿Qué día se estima que vence?",
  ultimoMov: "¿Qué día fue el último movimiento?", sector: "¿En qué sector está ahora?",
  estadoConvocatoria: "¿En qué estado está la convocatoria?", resolucion: "¿Cómo resolvió la convocatoria?",
  prorrogaMeses: "Prórroga", frenadoDonde: "¿Dónde está demorado?", frenadoDesde: "¿Desde qué día está demorado?", estado: "¿Se sigue tramitando?",
};
const preguntaDe = campo => PREGUNTAS[conceptoDeClave(campo.k)] || campo.label;

// Fechas: se guardan dd/mm/aaaa; el calendario usa aaaa-mm-dd.
const RE_FECHA = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const esCampoFecha = campo => !!campo.fecha || /^(inicio|vencimiento|inicioEstimado|vencimientoEstimado|ultimoMov|frenadoDesde)$/.test(conceptoDeClave(campo.k));
function aISO(v) {
  const m = RE_FECHA.exec(String(v || "").trim());
  return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : "";
}
const deISO = iso => (iso ? iso.split("-").reverse().join("/") : "");

// Arriba del bloque: N°, sector, estado, resolución y vencimiento.
function ResumenBloque({ bloque, d, puedeEditar, hoy }) {
  if (!COLOR_BLOQUE[bloque.id]) return null;
  const vacio = bloqueVacioIyV(d, bloque.id);
  const dato = concepto => datoBloqueIyV(d, bloque.id, concepto);
  const exp = expDeBloqueIyV(d, bloque.id);
  const tramite = [dato("sector"), dato("estadoConvocatoria")].filter(Boolean).join(" · ");
  const venc = dato("vencimiento");
  return (
    <div className={"rounded-xl border px-4 py-3 " + COLOR_BLOQUE[bloque.id]}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="text-base font-semibold">{bloque.titulo}</span>
        <span className={"text-base " + (exp ? "font-mono" : "italic opacity-70")}>{exp || (vacio ? "Sin datos cargados" : "Sin N° de expediente")}</span>
        {tramite && <span className="text-sm">{tramite}</span>}
        {dato("resolucion") && <span className="[&>span]:mt-0"><EtiquetaResolucion valor={dato("resolucion")} /></span>}
        {dato("apertura") && <span className="text-sm">Apertura {textoApertura(dato("apertura"))}</span>}
        {venc && (
          <span className="ml-auto flex items-center gap-1.5 text-sm">
            Vence {venc}<span className="[&>span]:mt-0"><EtiquetaDias dias={diasHasta(venc, hoy)} /></span>
          </span>
        )}
      </div>
      {vacio && (
        <p className="mt-1 text-sm opacity-80">
          {puedeEditar ? "Este bloque está vacío: completá los pasos para cargarlo." : "Este bloque no tiene datos cargados."}
        </p>
      )}
    </div>
  );
}

// Historial de observaciones de un bloque: las de su N° de expediente (las
// mismas en cualquier bloque o solapa donde esté ese N°), y un cuadro para
// agregar una.
function HistorialObs({ exp, clave, expCambiado, lista, puedeEditar, puedeEliminar, onAgregar, onBorrar }) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const ordenadas = [...lista].reverse();

  async function agregar() {
    if (!texto.trim()) return;
    setEnviando(true); setError("");
    const r = await onAgregar(clave, texto);
    setEnviando(false);
    if (r?.error) setError(r.error); else setTexto("");
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-800 flex flex-wrap items-center gap-1.5">
        <MessageSquare size={15} /> Observaciones {exp ? <>del <span className="font-mono">{exp}</span></> : <span className="text-slate-400">(este bloque todavía no tiene N° de expediente)</span>}
        <span className="text-slate-400">· {lista.length}</span>
      </p>
      {!clave ? (
        <p className="text-sm text-slate-500">Cargá la fila para agregar observaciones.</p>
      ) : (
        <>
          {ordenadas.length > 0 && (
            <ol className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {ordenadas.map(o => (
                <li key={o.id} className="text-sm bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-medium text-slate-700">{fmtFecha(String(o.fecha).slice(0, 10))}</span>
                    <span>{o.usuario}</span>
                    {puedeEliminar && (
                      <button type="button" onClick={() => onBorrar(o.id)} title="Borrar observación" className="ml-auto text-slate-300 hover:text-red-600"><Trash2 size={12} /></button>
                    )}
                  </div>
                  <p className="mt-0.5 text-slate-800 whitespace-pre-line break-words">{o.texto}</p>
                </li>
              ))}
            </ol>
          )}
          {puedeEditar && (
            <div className="flex items-start gap-2">
              <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={3} placeholder={"Escribí acá una observación nueva" + (exp ? " del " + exp : "") + ". Queda anotada con la fecha y tu nombre."}
                className={CLASE_ENTRADA + " flex-1 resize-y"} />
              <button type="button" onClick={agregar} disabled={enviando || !texto.trim()}
                className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40">
                {enviando ? "..." : "Agregar"}
              </button>
            </div>
          )}
          {expCambiado && <p className="text-[11px] text-amber-700">Cambiaste el N° de expediente: guardá los cambios para ver las observaciones del N° nuevo.</p>}
          {error && <p className="text-xs text-red-700">{error}</p>}
        </>
      )}
    </div>
  );
}
