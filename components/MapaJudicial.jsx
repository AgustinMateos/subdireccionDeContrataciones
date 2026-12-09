"use client";

import { useMemo, useState } from "react";
import { Search, X, ChevronDown, ChevronRight, MapPin } from "lucide-react";
import { MAPA_JUDICIAL, FUENTE_MAPA_JUDICIAL } from "@/lib/mapaJudicial";

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const tieneIntendencia = e => /intendencia/i.test(e[1]);
const CLASE_INPUT = "w-full text-sm bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:outline-none focus:border-slate-500 placeholder:text-slate-400";

// Mapa judicial: los edificios del Poder Judicial de la Nación por cámara
// y localidad (ver lib/mapaJudicial.js), con el mapa de cada cámara del PDF, con búsqueda por dependencia,
// dirección o localidad, filtro por cámara y por los que tienen Intendencia.
export default function MapaJudicial() {
  const [texto, setTexto] = useState("");
  const [camara, setCamara] = useState("");
  const [soloIntendencia, setSoloIntendencia] = useState(false);
  // Cámaras abiertas (con búsqueda o filtros, se abren todas las que quedan).
  const [abiertas, setAbiertas] = useState({});

  const filtrado = useMemo(() => {
    const q = norm(texto.trim());
    return MAPA_JUDICIAL
      .filter(c => !camara || c.n === camara)
      .map(c => ({
        ...c,
        localidades: c.localidades.map(l => ({
          ...l,
          edificios: l.edificios.filter(e => (!soloIntendencia || tieneIntendencia(e))
            && (!q || [c.camara, l.nombre, e[1], e[2]].some(x => norm(x).includes(q)))),
        })).filter(l => l.edificios.length),
      }))
      .filter(c => c.localidades.length);
  }, [texto, camara, soloIntendencia]);

  const total = MAPA_JUDICIAL.reduce((n, c) => n + c.localidades.reduce((m, l) => m + l.edificios.length, 0), 0);
  const cantidad = filtrado.reduce((n, c) => n + c.localidades.reduce((m, l) => m + l.edificios.length, 0), 0);
  const hayFiltros = !!(texto.trim() || camara || soloIntendencia);
  const abierta = c => hayFiltros || !!abiertas[c.n];
  const todasAbiertas = filtrado.every(abierta);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Mapa judicial</h2>
        <p className="text-xs text-slate-500">{FUENTE_MAPA_JUDICIAL}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_minmax(0,320px)_auto] gap-2 items-center">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Buscar dependencia, dirección o localidad (ej. Intendencia, Lavalle, Rosario)..." className={CLASE_INPUT + " pl-8"} />
          </div>
          <select value={camara} onChange={e => setCamara(e.target.value)} className={CLASE_INPUT + (camara ? "" : " text-slate-400")}>
            <option value="">Todas las cámaras</option>
            {MAPA_JUDICIAL.map(c => <option key={c.n} value={c.n}>{c.n} · {c.camara}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer whitespace-nowrap">
            <input type="checkbox" checked={soloIntendencia} onChange={e => setSoloIntendencia(e.target.checked)} className="w-4 h-4 accent-slate-900" />
            Solo con Intendencia
          </label>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 flex-wrap">
          <span>{hayFiltros ? cantidad + " de " + total + " edificios" : total + " edificios en " + MAPA_JUDICIAL.length + " cámaras"}</span>
          <div className="flex items-center gap-3">
            {hayFiltros && (
              <button type="button" onClick={() => { setTexto(""); setCamara(""); setSoloIntendencia(false); }} className="flex items-center gap-1 font-medium hover:text-slate-900">
                <X size={12} /> Limpiar filtros
              </button>
            )}
            {!hayFiltros && (
              <button type="button" onClick={() => setAbiertas(todasAbiertas ? {} : Object.fromEntries(MAPA_JUDICIAL.map(c => [c.n, true])))} className="font-medium hover:text-slate-900">
                {todasAbiertas ? "Cerrar todas" : "Abrir todas"}
              </button>
            )}
          </div>
        </div>
      </div>

      {filtrado.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-10 text-center text-sm text-slate-500">No hay edificios con esos filtros.</div>
      ) : filtrado.map(c => {
        const n = c.localidades.reduce((m, l) => m + l.edificios.length, 0);
        return (
          <div key={c.n} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button type="button" onClick={() => setAbiertas(a => ({ ...a, [c.n]: !a[c.n] }))} disabled={hayFiltros} aria-expanded={abierta(c)}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 disabled:hover:bg-white disabled:cursor-default">
              <span className="shrink-0 min-w-[42px] text-center text-xs font-bold px-2 py-1 rounded bg-amber-300 text-slate-900">{c.n}</span>
              <span className="flex-1 text-sm font-semibold text-slate-900">{c.camara}</span>
              <span className="text-[11px] text-slate-500 whitespace-nowrap">{c.localidades.length} localidad{c.localidades.length !== 1 ? "es" : ""} · {n} edificio{n !== 1 ? "s" : ""}</span>
              {!hayFiltros && (abierta(c) ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />)}
            </button>
            {abierta(c) && (
              <div className="border-t border-slate-100 px-4 py-3 flex flex-col md:flex-row gap-4 md:gap-6">
                {/* El mapa de la cámara, recortado del PDF (public/mapa-judicial). */}
                <img src={"/mapa-judicial/" + c.n + ".png"} alt={"Mapa de la " + c.camara} loading="lazy"
                  className="w-full max-w-[280px] md:w-[240px] h-auto self-center md:self-start shrink-0" />
                <div className="min-w-0 flex-1 space-y-4">
                {c.localidades.map(l => (
                  <div key={l.nombre}>
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-700 mb-1.5">
                      <MapPin size={12} className="text-sky-600" /> {l.nombre}
                    </p>
                    <ul className="space-y-1.5">
                      {l.edificios.map(e => (
                        <li key={e[0] + e[2]} className="flex gap-2 text-sm">
                          <span className="shrink-0 w-6 text-right font-semibold text-slate-400 tabular-nums">{e[0]}.</span>
                          <span className="min-w-0 text-slate-800">
                            {e[1]}
                            <span className="text-slate-500 italic"> / {e[2]}</span>
                            {tieneIntendencia(e) && <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-700 not-italic">Intendencia</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
