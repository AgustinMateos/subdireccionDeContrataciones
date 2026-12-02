"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { X, Plus, Download, Trash2, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Users } from "lucide-react";
import * as XLSX from "xlsx";
import { ALERTA_ESTILO } from "@/lib/constants";
import { alertaDias } from "@/lib/diasEnSector";
import { fmtFecha } from "@/lib/utils";
import { hoyLocalISO } from "@/lib/mesaEntradas";
import { EMAIL_JEFA_SUBDIRECCION, fechaISO } from "@/lib/resoluciones";
import {
  SLUG_LICITACIONES, JURISDICCIONES_LICITACIONES as JURISDICCIONES_BASE, RUBROS_LICITACIONES as RUBROS_BASE, ENCUADRES_LICITACIONES as ENCUADRES_BASE,
  SECTORES_LICITACIONES as SECTORES_BASE, FILTRO_BIENES_DE_USO, esBienDeUso, anioExpediente,
  PARTIDAS_INCISO_4, NO_ES_BIEN_DE_USO, partidaDe, partidaSegunRubro, etiquetaPartida, esAnticipo,
  RESULTADOS_LICITACION as RESULTADOS_BASE, FILTRO_CUALQUIER_RESULTADO,
  ESTADOS_INTERNOS_LICITACIONES as ESTADOS_INTERNOS_BASE, ESTADOS_CONVOCATORIA_LICITACIONES as ESTADOS_CONVOCATORIA_BASE,
  AGENTES_LICITACIONES as AGENTES_BASE, AGENTE_POR_JURISDICCION,
  agentePorJurisdiccion, compararLicitaciones, diasEnSectorLicitacion, esPrioritarioLicitacion, esTerminada, estaEnLicitaciones,
} from "@/lib/licitaciones";
import BotonAccion from "./BotonAccion";
import Paginacion, { OPCIONES_POR_PAGINA } from "./Paginacion";
import EstrellaPrioridad from "./EstrellaPrioridad";
import EtiquetasPrioridad from "./EtiquetasPrioridad";
import CampoOpciones from "./CampoOpciones";
import EtiquetaResolucion from "./EtiquetaResolucion";
import { RESOLUCIONES_CONV_LICITACIONES as RESOLUCIONES_CONV_BASE, pideMotivo, esFrenado, textoFrenado } from "@/lib/resolucionConv";
import { CampoMotivos } from "./ModalMotivosNoAdjudicacion";
import AnalisisLicitaciones from "./AnalisisLicitaciones";
import { noLlevaOrdenCompra, NO_LLEVA_OC } from "@/lib/inciso4";
import PresupuestoBienesDeUso from "./PresupuestoBienesDeUso";
import { PRESUPUESTO_LICITACIONES } from "@/lib/presupuestoLicitaciones";
import { SelectRapido, FiltroColumna, DatoFicha, Dato, Bloque, BotonesPorAgente, SIN_AGENTE } from "./PanelResoluciones";
import {
  AbrirTodos, CLASE_ENTRADA, Campo, ElegirDeLista, ElegirDia, Entrada, Paso, Pregunta, SiNo, usePasos,
} from "./FormularioFacil";
import { expParaBuscar, mismoExp } from "@/lib/numeroExpediente";

// Las opciones de los desplegables, filtros y botones, en orden
// alfabético; "Otros" (y lo que empiece así), siempre al final.
const esOtros = o => /^otro/i.test(String(o));
export function alfabetico(lista) {
  return [...lista].sort((a, b) => esOtros(a) - esOtros(b) || String(a).localeCompare(String(b), "es", { sensitivity: "base", numeric: true }));
}
const JURISDICCIONES_LICITACIONES = alfabetico(JURISDICCIONES_BASE);
const RUBROS_LICITACIONES = alfabetico(RUBROS_BASE);
const ENCUADRES_LICITACIONES = alfabetico(ENCUADRES_BASE);
const SECTORES_LICITACIONES = alfabetico(SECTORES_BASE);
const ESTADOS_INTERNOS_LICITACIONES = alfabetico(ESTADOS_INTERNOS_BASE);
const ESTADOS_CONVOCATORIA_LICITACIONES = alfabetico(ESTADOS_CONVOCATORIA_BASE);
const AGENTES_LICITACIONES = alfabetico(AGENTES_BASE);
const RESOLUCIONES_CONV = alfabetico(RESOLUCIONES_CONV_BASE);
const RESULTADOS_LICITACION = alfabetico(RESULTADOS_BASE);

const CLAVE_OCULTAS = "licitaciones.columnasOcultas";
const norm = s => String(s || "").trim().toLowerCase();
const fecha = f => (f ? fmtFecha(fechaISO(f)) : "-");
const CLASE_INPUT = "w-full text-xs font-normal bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 hover:border-slate-500 transition-colors focus:outline-none focus:border-slate-500 placeholder:text-slate-400";


const ETIQUETA_CAMPO = { sector: "Sector", estadoInterno: "Estado interno", estadoConvocatoria: "Estado convocatoria", resolucionConv: "Resolución conv.", motivoResolucion: "Motivo" };

function filtroVacio() {
  return { exp: "", anio: "", anioMov: "", objeto: "", jurisdiccion: "", rubro: "", partida: "", resultado: "", encuadre: "", sector: "", estadoInterno: "", estadoConvocatoria: "", resolucionConv: "", agente: "" };
}

const VACIO = {
  exp: "", jurisdiccion: "", organismo: "", domicilio: "", rubro: "", objeto: "", monto: "", plazoEjecucion: "",
  encuadre: "", partida: "", fechaUltimoMov: "", sector: "", estadoInterno: "", estadoConvocatoria: "", resolucionConv: "", motivoResolucion: "", motivoDetalle: "", frenadoDonde: "", frenadoDesde: "", ordenCompra: "", observaciones: "",
  agente: "", paseFirma: "", prioritario: false,
};

function aFormulario(e) {
  if (!e) return { ...VACIO, fechaUltimoMov: hoyLocalISO(), sector: "Licitaciones" };
  const f = {};
  for (const k of Object.keys(VACIO)) f[k] = e[k] ?? "";
  for (const k of ["fechaUltimoMov", "paseFirma", "frenadoDesde"]) f[k] = fechaISO(e[k]);
  // El cuadro de observaciones es para agregar una nueva: las anteriores
  // quedan en el historial.
  f.observaciones = "";
  return f;
}

// "COMODORO RIVADAVIA" → "Comodoro Rivadavia".
const tituloJurisdiccion = s => s.toLowerCase().replace(/(^|\s)\S/g, l => l.toUpperCase());

// Alta / edición de un expediente, con la misma forma que la ficha de
// Resoluciones: "Información" (todo a la vista, sin editar), "Carga de
// datos" en pasos numerados y "Observaciones e historial". Al editar, la
// jefa ve los datos como ficha: solo cambia agente, prioridad y el último
// movimiento.
// `resultado`: lo de fracasos / desiertas / revocadas / parciales que sale
// de Resoluciones (si lo hay, se muestra junto a las observaciones).
export function FormularioLicitacion({ inicial, esJefa, onCerrar, onGuardar, onEliminar, resultado, motivoResoluciones }) {
  const [f, setF] = useState(() => aFormulario(inicial));
  // Un expediente cargado abre en "Información"; uno nuevo, en la carga.
  const [solapa, setSolapa] = useState(inicial ? "info" : "datos");
  const [alAbrir] = useState(() => JSON.stringify(aFormulario(inicial)));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [versionAlAbrir] = useState(inicial?.actualizadoEn);
  const cambioMientrasEditaba = !!inicial && inicial.actualizadoEn !== versionAlAbrir;
  const fijo = esJefa && !!inicial;
  // Pasos abiertos: en un alta (y para la jefa), el primero; al editar,
  // dónde está y cómo sigue.
  const pasos = usePasos(!inicial || fijo ? { 1: true } : { 3: true }, n => resumenPaso(n, f));
  const paso = pasos.paso;

  function set(campo, valor) {
    setF(prev => {
      const nuevo = { ...prev, [campo]: valor };
      // Al pasar a Demorado, "desde" arranca en hoy (se puede cambiar).
      if (campo === "resolucionConv" && esFrenado(valor) && !nuevo.frenadoDesde) nuevo.frenadoDesde = hoyLocalISO();
      // En un alta de la jefa, el agente sigue a la jurisdicción mientras
      // no lo haya cambiado a mano.
      if (campo === "jurisdiccion" && !inicial && (!prev.agente || prev.agente === agentePorJurisdiccion(prev.jurisdiccion))) {
        nuevo.agente = agentePorJurisdiccion(valor) || "";
      }
      return nuevo;
    });
    setError("");
  }

  async function guardar() {
    if (!f.exp.trim() || !f.objeto.trim()) {
      setError("Completá N° de expediente y objeto.");
      setSolapa("datos");
      pasos.abrir(1, 2);
      return;
    }
    setGuardando(true);
    // Sin observación nueva, queda la última que tenía.
    const res = await onGuardar({ ...f, observaciones: f.observaciones.trim() || inicial?.observaciones || "" });
    setGuardando(false);
    if (res?.error) setError(res.error);
  }

  async function eliminar() {
    setGuardando(true);
    await onEliminar();
    setGuardando(false);
  }

  const historial = [...(inicial?.movimientos || [])].reverse();
  const dias = inicial ? diasEnSectorLicitacion(inicial) : null;
  const sugerido = agentePorJurisdiccion(f.jurisdiccion);
  const partidas = [...Object.keys(PARTIDAS_INCISO_4), NO_ES_BIEN_DE_USO];
  const textoOC = noLlevaOrdenCompra(f.encuadre) && !f.ordenCompra ? NO_LLEVA_OC : f.ordenCompra;
  const textoPartida = etiquetaPartida(partidaDe(f)) + (f.partida ? "" : " (según el rubro)");

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={guardando ? undefined : onCerrar} />
      {/* Alto fijo: no salta al cambiar de solapa. */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[min(92vh,820px)] flex flex-col overflow-hidden">
        {/* Encabezado: a la vista en todas las solapas. */}
        <div className="px-6 pt-4 border-b border-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                {inicial ? <>Expediente <span className="font-mono">{inicial.exp}</span></> : "Nuevo expediente"}
              </h2>
              {inicial && <p className="text-xs text-slate-500 truncate" title={inicial.objeto}>{inicial.objeto}</p>}
              {inicial && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <EtiquetasPrioridad expediente={inicial} />
                  {[inicial.sector, inicial.estadoConvocatoria, inicial.estadoInterno].filter(Boolean).map(t => (
                    <span key={t} className="mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-700">{t}</span>
                  ))}
                  {dias != null && (
                    <span className={"mt-1 text-[11px] font-medium px-2 py-0.5 rounded border " + ALERTA_ESTILO[alertaDias(dias)]}>{dias} día{dias !== 1 ? "s" : ""} en sector</span>
                  )}
                  <EtiquetaResolucion valor={inicial.resolucionConv} />
                  {esFrenado(inicial.resolucionConv) && (
                    <span className="mt-1 text-[11px] text-yellow-900">{textoFrenado(inicial.frenadoDonde, inicial.frenadoDesde, hoyLocalISO())}</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {inicial && (
                <button onClick={() => setConfirmarEliminar(true)} title="Eliminar" className="p-1.5 rounded-md hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
              )}
              <button onClick={onCerrar} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"><X size={18} /></button>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-3">
            {[
              inicial && { id: "info", etiqueta: "Información" },
              { id: "datos", etiqueta: "Carga de datos" },
              { id: "movimientos", etiqueta: inicial ? "Observaciones e historial (" + historial.length + ")" : "Observaciones" },
            ].filter(Boolean).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSolapa(t.id)}
                className={"px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors " +
                  (solapa === t.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
              >
                {t.etiqueta}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cambioMientrasEditaba && (
            <div className="border border-amber-300 bg-amber-50 rounded-md p-3 text-sm text-amber-900">
              Este expediente cambió mientras lo tenías abierto (lo modificó otra persona). Cerrá sin guardar y volvé a abrirlo para ver los cambios; si guardás ahora, se pisan con lo que tenés en pantalla.
            </div>
          )}
          {confirmarEliminar && (
            <div className="border border-red-200 bg-red-50 rounded-md p-3 flex items-center justify-between gap-3">
              <p className="text-sm text-red-800">Este expediente y su historial se borrarán definitivamente.</p>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => setConfirmarEliminar(false)} disabled={guardando} className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium">Cancelar</button>
                <BotonAccion onClick={eliminar} cargando={guardando} cargandoTexto="Eliminando..."
                  className="px-3 py-1.5 rounded-md bg-red-700 text-white text-xs font-medium hover:bg-red-800">
                  Eliminar definitivamente
                </BotonAccion>
              </div>
            </div>
          )}

          {solapa === "datos" && <AbrirTodos pasos={pasos} total={3} />}
          {solapa === "info" ? (
            <InfoLicitacion e={inicial} historial={historial} irA={setSolapa} motivoResoluciones={motivoResoluciones} />
          ) : solapa === "datos" && fijo ? (
            // La jefa ve la ficha: solo cambia agente, prioridad y último movimiento.
            <>
              <Paso {...paso(1)} titulo="El expediente">
                <DatoFicha label="N° de expediente" valor={f.exp} mono />
                <DatoFicha label="Jurisdicción" valor={f.jurisdiccion} />
                <Campo pregunta="¿A quién se le asigna?" ancho>
                  <ElegirAgente valor={f.agente} onChange={v => set("agente", v)} />
                </Campo>
                <Campo pregunta="¿Es prioritario?">
                  <SiNo valor={!!f.prioritario} onChange={v => set("prioritario", v)} si="Sí, prioritario" no="No" />
                </Campo>
              </Paso>
              <Paso {...paso(2)} titulo="Qué se contrata">
                <DatoFicha label="Objeto" valor={f.objeto} />
                <DatoFicha label="Organismo" valor={f.organismo} />
                <DatoFicha label="Domicilio" valor={f.domicilio} />
                <DatoFicha label="Rubro" valor={f.rubro} />
                <DatoFicha label="Partida (Inciso 4)" valor={textoPartida} />
                <DatoFicha label="Encuadre" valor={f.encuadre} />
                <DatoFicha label="Orden de compra" valor={textoOC} />
                <DatoFicha label="Monto" valor={f.monto} />
                <DatoFicha label="Plazo de ejecución (DH)" valor={f.plazoEjecucion} />
              </Paso>
              <Paso {...paso(3)} titulo="Dónde está y cómo sigue · lo carga Licitaciones">
                <DatoFicha label="Sector donde está" valor={f.sector} />
                <Campo pregunta="¿Qué día fue el último movimiento?">
                  <ElegirDia valor={f.fechaUltimoMov} onChange={v => set("fechaUltimoMov", v)} />
                </Campo>
                <DatoFicha label="Estado interno" valor={f.estadoInterno} />
                <DatoFicha label="Estado de la convocatoria" valor={f.estadoConvocatoria} />
                <DatoFicha label="Resolución de la convocatoria" valor={f.resolucionConv || "Sin definir"} />
                {esFrenado(f.resolucionConv) && <DatoFicha label="Demorado" valor={textoFrenado(f.frenadoDonde, f.frenadoDesde, hoyLocalISO())} />}
                {pideMotivo(f.resolucionConv) && <DatoFicha label="Motivo" valor={[f.motivoResolucion, f.motivoDetalle].filter(Boolean).join(" · ")} />}
                <DatoFicha label="Pase a la firma" valor={fecha(f.paseFirma)} />
              </Paso>
            </>
          ) : solapa === "datos" ? (
            <>
              <p className="text-sm text-slate-600">Completá lo que sepas; lo demás se puede cargar después. Lo único obligatorio es el <b>N° de expediente</b> y el <b>objeto</b>. Tocá cada paso para abrirlo.</p>

              <Paso {...paso(1)} titulo="El expediente">
                <Campo pregunta="N° de expediente (obligatorio)">
                  <Entrada valor={f.exp} onChange={v => set("exp", v)} ejemplo="13-05999/2025" mono />
                </Campo>
                <Campo pregunta="Jurisdicción" ayuda="Tocá para ver la lista, o escribí una parte para buscar.">
                  <CampoOpciones grande value={f.jurisdiccion} onChange={v => set("jurisdiccion", v)} opciones={JURISDICCIONES_LICITACIONES} placeholder="Elegí o escribí" />
                </Campo>
                <Campo pregunta="Agente asignado" ancho>
                  {esJefa ? <ElegirAgente valor={f.agente} onChange={v => set("agente", v)} /> : (
                    <p className="text-base text-slate-800 py-2">
                      {(inicial ? f.agente : sugerido) || "Sin asignar"}{" "}
                      <span className="text-sm text-slate-500">({inicial ? "lo asigna la jefa" : "según la jurisdicción; lo asigna la jefa"})</span>
                    </p>
                  )}
                </Campo>
                <Campo pregunta="¿Es prioritario?" ancho={!esJefa}>
                  {esJefa ? <SiNo valor={!!f.prioritario} onChange={v => set("prioritario", v)} si="Sí, prioritario" no="No" />
                    : <p className="text-base text-slate-800 py-2">{f.prioritario ? "Sí" : "No"} <span className="text-sm text-slate-500">(lo marca la jefa de la Subdirección)</span></p>}
                </Campo>
              </Paso>

              <Paso {...paso(2)} titulo="Qué se contrata">
                <Campo pregunta="Objeto: ¿Qué se contrata? (obligatorio)" ancho>
                  <Entrada valor={f.objeto} onChange={v => set("objeto", v)} ejemplo="ADQUISICIÓN DE MOBILIARIO" />
                </Campo>
                <Campo pregunta="Organismo">
                  <Entrada valor={f.organismo} onChange={v => set("organismo", v)} ejemplo="TRIBUNAL ORAL FEDERAL N° 2" />
                </Campo>
                <Campo pregunta="Domicilio">
                  <Entrada valor={f.domicilio} onChange={v => set("domicilio", v)} ejemplo="AV. SANTA FE 1234" />
                </Campo>
                <Campo pregunta="¿De qué rubro es?" ancho>
                  <ElegirDeLista opciones={RUBROS_LICITACIONES} valor={f.rubro} onChange={v => set("rubro", v)} otro="Otro rubro" />
                </Campo>
                <Campo pregunta="Partida (Inciso 4 · bienes de uso)" ayuda={esAnticipo(f) ? "Es un anticipo de fondos: no cuenta como bien de uso." : ""} ancho>
                  <ElegirDeLista opciones={partidas} valor={f.partida} onChange={v => set("partida", v)} etiqueta={etiquetaPartida}
                    vacio={"Según el rubro (" + etiquetaPartida(partidaSegunRubro(f.rubro)) + ")"} />
                </Campo>
                <Campo pregunta="¿Cuál es el encuadre?" ancho>
                  <ElegirDeLista opciones={ENCUADRES_LICITACIONES} valor={f.encuadre} onChange={v => set("encuadre", v)} otro="Otro encuadre" />
                </Campo>
                <Campo pregunta="Orden de compra">
                  {noLlevaOrdenCompra(f.encuadre) && !f.ordenCompra
                    ? <p className="text-base text-slate-800 py-2">{NO_LLEVA_OC} <span className="text-sm text-slate-500">({f.encuadre})</span></p>
                    : <Entrada valor={f.ordenCompra} onChange={v => set("ordenCompra", v)} ejemplo="N° de OC" />}
                </Campo>
                <Campo pregunta="Monto">
                  <Entrada valor={f.monto} onChange={v => set("monto", v)} ejemplo="$ 61.096.888,00" />
                </Campo>
                <Campo pregunta="Plazo de ejecución (días hábiles)" ancho>
                  <Entrada valor={f.plazoEjecucion} onChange={v => set("plazoEjecucion", v)} ejemplo="30 o Reng 1 y 2: 20 DH" />
                </Campo>
              </Paso>

              <Paso {...paso(3)} titulo="Dónde está y cómo sigue">
                <Campo pregunta="¿En qué sector está ahora?" ancho>
                  <ElegirDeLista opciones={SECTORES_LICITACIONES} valor={f.sector} onChange={v => set("sector", v)} otro="Otro sector" />
                </Campo>
                <Campo pregunta="¿Qué día fue el último movimiento?" ancho>
                  <ElegirDia valor={f.fechaUltimoMov} onChange={v => set("fechaUltimoMov", v)} />
                </Campo>
                <Campo pregunta="¿Cuál es el estado interno?" ancho>
                  <ElegirDeLista opciones={ESTADOS_INTERNOS_LICITACIONES} valor={f.estadoInterno} onChange={v => set("estadoInterno", v)} otro="Otro estado" />
                </Campo>
                <Campo pregunta="¿En qué estado está la convocatoria?" ayuda="Concluido o Archivado: pasa a Concluidos y archivados y deja de contar días." ancho>
                  <ElegirDeLista opciones={ESTADOS_CONVOCATORIA_LICITACIONES} valor={f.estadoConvocatoria} onChange={v => set("estadoConvocatoria", v)} otro="Otro estado" />
                </Campo>
                <Campo pregunta="¿Cómo resolvió la convocatoria?" ancho>
                  <ElegirDeLista opciones={conActual(RESOLUCIONES_CONV, f.resolucionConv)} valor={f.resolucionConv} onChange={v => set("resolucionConv", v)} vacio="Sin definir" />
                  {esFrenado(f.resolucionConv) && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4 space-y-4">
                      <div>
                        <Pregunta>¿Dónde está demorado?</Pregunta>
                        <ElegirDeLista opciones={SECTORES_LICITACIONES} valor={f.frenadoDonde} onChange={v => set("frenadoDonde", v)} otro="Otro sector" />
                      </div>
                      <div>
                        <Pregunta>¿Desde qué día?</Pregunta>
                        <ElegirDia valor={f.frenadoDesde} onChange={v => set("frenadoDesde", v)} />
                      </div>
                      <p className="text-sm text-yellow-900">{textoFrenado(null, f.frenadoDesde, hoyLocalISO())}</p>
                    </div>
                  )}
                  {pideMotivo(f.resolucionConv) && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4 space-y-4">
                      <div className="space-y-2">
                        <Pregunta>¿Por qué no se adjudicó? <span className="text-sm font-normal text-slate-500">(podés elegir más de uno)</span></Pregunta>
                        <CampoMotivos resolucion={f.resolucionConv} value={f.motivoResolucion} onChange={v => set("motivoResolucion", v)} label="" grande />
                        {motivoResoluciones && (
                          <p className="text-sm text-violet-800">
                            Según Resoluciones: {motivoResoluciones}{!f.motivoResolucion && " (se usa en el análisis mientras no cargues uno)"}
                          </p>
                        )}
                      </div>
                      <div>
                        <Pregunta>Detalle del motivo</Pregunta>
                        <Entrada valor={f.motivoDetalle} onChange={v => set("motivoDetalle", v)} ejemplo="renglones 2 y 3 sin ofertas" />
                      </div>
                    </div>
                  )}
                </Campo>
                <Campo pregunta="¿Qué día pasó a la firma?" ancho>
                  <ElegirDia valor={f.paseFirma} onChange={v => set("paseFirma", v)} />
                </Campo>
              </Paso>
            </>
          ) : (
            <>
              {resultado?.deResoluciones && (
                <section className="space-y-2">
                  <Pregunta>Lo que dice Resoluciones</Pregunta>
                  <p className="text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 whitespace-pre-line">{resultado.deResoluciones}</p>
                </section>
              )}
              <section className="space-y-2">
                <Pregunta>{inicial ? "¿Querés dejar una observación?" : "Observaciones"}</Pregunta>
                <textarea value={f.observaciones} onChange={e => set("observaciones", e.target.value)} rows={4}
                  placeholder="Escribí acá. Al guardar, queda anotada con la fecha y tu nombre."
                  className={CLASE_ENTRADA + " resize-y"} />
              </section>

              {inicial && (
                <section className="space-y-3">
                  <h3 className="text-base font-semibold text-slate-900">Lo que pasó con este expediente ({historial.length})</h3>
                  {historial.length === 0 ? (
                    <p className="text-sm text-slate-500">Todavía no hay nada anotado.</p>
                  ) : (
                    <ol className="relative border-l border-slate-200 ml-1.5 space-y-4">
                      {historial.map(m => {
                        const esObs = m.campo === "Observaciones";
                        return (
                          <li key={m.id} className="pl-5 relative">
                            <span className={"absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white " + (esObs ? "bg-slate-400" : "bg-slate-800")} />
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                              <span className="font-medium text-slate-700">{fecha(m.fecha)}</span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{m.campo}</span>
                              <span className="ml-auto">{m.usuario}</span>
                            </div>
                            {esObs ? (
                              <p className="mt-1 text-sm text-slate-800 whitespace-pre-line bg-slate-50 border border-slate-100 rounded-md px-3 py-2">{m.valor}</p>
                            ) : (
                              <p className="mt-1 text-sm flex flex-wrap items-center gap-1.5">
                                {m.anterior && (<><span className="text-slate-500 line-through">{m.anterior}</span><ArrowRight size={13} className="text-slate-400" /></>)}
                                <span className="font-medium text-slate-900">{m.valor}</span>
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        {/* Guardar toma todas las solapas. En "Información" sin cambios
            pendientes, solo cerrar o ir a editar. */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-end gap-2">
          {error && <p className="mr-auto text-sm font-medium text-red-700">{error}</p>}
          {solapa === "info" && JSON.stringify(f) === alAbrir ? (
            <>
              <button onClick={onCerrar} className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50">Cerrar</button>
              <button onClick={() => setSolapa("datos")} className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800">
                {fijo ? "Asignar o cambiar datos" : "Cargar o cambiar datos"}
              </button>
            </>
          ) : (
            <>
              <button onClick={onCerrar} disabled={guardando} className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50">
                {fijo ? "Cerrar" : "Cancelar sin guardar"}
              </button>
              <BotonAccion onClick={guardar} cargando={guardando}
                className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50">
                {inicial ? "Guardar cambios" : "Guardar el expediente"}
              </BotonAccion>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// La lista con lo que ya tiene cargado, si no está (p. ej. "Frenado", el
// nombre anterior de Demorado).
const conActual = (lista, valor) => (valor && !lista.includes(valor) ? [...lista, valor] : lista);

// Agentes del departamento en botones (más el que ya tenía, si no está).
function ElegirAgente({ valor, onChange }) {
  return <ElegirDeLista opciones={conActual(AGENTES_LICITACIONES, valor)} valor={valor} onChange={onChange} vacio="Sin asignar" />;
}

// Lo que se ve de cada paso cuando está cerrado.
function resumenPaso(n, f) {
  const partes = {
    1: [f.exp, f.jurisdiccion, f.agente && "Agente: " + f.agente, f.prioritario && "Prioritario"],
    2: [f.objeto, f.rubro, f.encuadre, f.monto],
    3: [f.sector && "En " + f.sector, f.estadoInterno, f.estadoConvocatoria, f.resolucionConv],
  }[n];
  return partes.filter(Boolean).join(" · ");
}

// Solapa "Información": todo el expediente a la vista, como quedó guardado.
function InfoLicitacion({ e, historial, irA, motivoResoluciones }) {
  const dias = diasEnSectorLicitacion(e);
  const ultimos = historial.slice(0, 4);
  return (
    <>
      <Bloque titulo="Dónde está hoy">
        <Dato label="Sector"><span className="font-semibold">{e.sector}</span></Dato>
        <Dato label="Días en el sector">
          {dias != null && <span className={"inline-block text-sm font-medium px-2 py-0.5 rounded border " + ALERTA_ESTILO[alertaDias(dias)]}>{dias} día{dias !== 1 ? "s" : ""} (desde el {fecha(e.fechaUltimoMov)})</span>}
        </Dato>
        <Dato label="Estado interno">{e.estadoInterno}</Dato>
        <Dato label="Estado de la convocatoria"><span className={esTerminada(e) ? "font-semibold text-emerald-700" : ""}>{e.estadoConvocatoria}</span></Dato>
        <Dato label="Resolución de la convocatoria">{e.resolucionConv}</Dato>
        <Dato label="Último movimiento">{e.fechaUltimoMov && fecha(e.fechaUltimoMov)}</Dato>
        {esFrenado(e.resolucionConv) && <Dato label="Demorado" ancho>{textoFrenado(e.frenadoDonde, e.frenadoDesde, hoyLocalISO())}</Dato>}
        {pideMotivo(e.resolucionConv) && (
          <Dato label="Por qué no se adjudicó" ancho>
            {[e.motivoResolucion || (motivoResoluciones && motivoResoluciones + " (según Resoluciones)"), e.motivoDetalle].filter(Boolean).join(" · ")}
          </Dato>
        )}
        <Dato label="Pase a la firma">{e.paseFirma && fecha(e.paseFirma)}</Dato>
      </Bloque>

      <Bloque titulo="El expediente">
        <Dato label="N° de expediente"><span className="font-mono">{e.exp}</span></Dato>
        <Dato label="Jurisdicción">{e.jurisdiccion}</Dato>
        <Dato label="Agente asignado">{e.agente}</Dato>
        <Dato label="Prioridad">{e.enPlanObras ? "Prioritario (Plan de Obras)" : e.prioritario ? "Prioritario" : "Normal"}</Dato>
      </Bloque>

      <Bloque titulo="Qué se contrata">
        <Dato label="Objeto" ancho>{e.objeto}</Dato>
        <Dato label="Organismo">{e.organismo}</Dato>
        <Dato label="Domicilio">{e.domicilio}</Dato>
        <Dato label="Rubro">{e.rubro}</Dato>
        <Dato label="Partida (Inciso 4)">{etiquetaPartida(partidaDe(e)) + (e.partida ? "" : " (según el rubro)")}</Dato>
        <Dato label="Encuadre">{e.encuadre}</Dato>
        <Dato label="Orden de compra">{noLlevaOrdenCompra(e.encuadre) && !e.ordenCompra ? NO_LLEVA_OC : e.ordenCompra}</Dato>
        <Dato label="Monto">{e.monto}</Dato>
        <Dato label="Plazo de ejecución (DH)">{e.plazoEjecucion}</Dato>
      </Bloque>

      <section className="rounded-xl border border-slate-200 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Lo último</h3>
          <button type="button" onClick={() => irA("movimientos")} className="text-sm text-slate-700 underline hover:text-slate-900">Ver observaciones e historial</button>
        </div>
        {e.observaciones && (
          <div className="mb-3">
            <p className="text-xs font-medium text-slate-500">Última observación</p>
            <p className="mt-1 text-base text-slate-800 whitespace-pre-line bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">{e.observaciones}</p>
          </div>
        )}
        {ultimos.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay nada anotado.</p> : (
          <ul className="space-y-1.5">
            {ultimos.map(m => (
              <li key={m.id} className="text-sm text-slate-700">
                <span className="font-medium text-slate-900">{fecha(m.fecha)}</span> · {m.campo}:{" "}
                {m.anterior && m.campo !== "Observaciones" ? <>{m.anterior} → </> : null}
                <span className="font-medium">{m.valor}</span>
                <span className="text-slate-400"> · {m.usuario}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

// Cuadro de la planilla: cuántos expedientes tiene cada agente en el
// departamento y qué jurisdicciones atiende. Tocar un agente filtra.
function ResumenAgentes({ lista, onElegir }) {
  const [verReparto, setVerReparto] = useState(false);
  const enDepto = lista.filter(e => estaEnLicitaciones(e) && !esTerminada(e));
  const agentes = [...new Set([...AGENTES_LICITACIONES, ...enDepto.map(e => e.agente).filter(Boolean)])];
  const cuenta = a => enDepto.filter(e => e.agente === a).length;
  const sinAsignar = enDepto.filter(e => !String(e.agente || "").trim()).length;
  const reparto = AGENTES_LICITACIONES
    .map(a => [a, AGENTE_POR_JURISDICCION.filter(([, ag]) => ag === a).map(([j]) => tituloJurisdiccion(j))])
    .filter(([, js]) => js.length);

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <Users size={15} className="text-slate-400" />
          <span>En el departamento:</span>
          <span className="font-semibold text-slate-900 tabular-nums">{enDepto.length}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {agentes.map(a => (
            <button key={a} type="button" onClick={() => onElegir(a)} title={"Ver los de " + a}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400">
              {a} <span className="font-semibold tabular-nums text-slate-900">{cuenta(a)}</span>
            </button>
          ))}
          {sinAsignar > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-800">
              Sin asignar <span className="font-semibold tabular-nums">{sinAsignar}</span>
            </span>
          )}
        </div>
        <button type="button" onClick={() => setVerReparto(v => !v)} className="ml-auto flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900">
          Reparto por jurisdicción <ChevronDown size={12} className={"transition-transform " + (verReparto ? "rotate-180" : "")} />
        </button>
      </div>
      {verReparto && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 pt-2 border-t border-slate-100 text-xs">
          {reparto.map(([a, js]) => (
            <div key={a}><span className="font-semibold text-slate-900">{a}</span> <span className="text-slate-500">· {js.join(", ")}</span></div>
          ))}
        </div>
      )}
    </div>
  );
}

// Solapas del panel: qué expedientes muestra cada una (el Inicio de la
// jefa cuenta con las mismas).
// `muestra` y `orden` se leen debajo del título de la tabla (el orden es
// el de compararLicitaciones).
const POR_ULTIMO_MOV = "por último movimiento, el más antiguo arriba (sin fecha, al final)";
const ORDEN_COMUN = "Primero los prioritarios; después " + POR_ULTIMO_MOV + ".";
export const SOLAPAS = [
  { id: "general", etiqueta: "General", incluye: () => true,
    muestra: "Todos los expedientes: en trámite, concluidos y archivados.",
    orden: "Primero los prioritarios; después " + POR_ULTIMO_MOV + ". Los concluidos y archivados, al fondo." },
  { id: "escritorio", etiqueta: "Escritorio", incluye: e => !esTerminada(e),
    muestra: "Los que siguen en trámite (ni concluidos ni archivados), estén en Licitaciones o en otro sector.", orden: ORDEN_COMUN },
  { id: "prioritarios", etiqueta: "Prioritarios", incluye: e => !esTerminada(e) && esPrioritarioLicitacion(e),
    muestra: "En trámite y prioritarios: marcados con estrella por la jefa o en el Plan de Obras.", orden: "Ordenados " + POR_ULTIMO_MOV + "." },
  { id: "enDepto", etiqueta: "En Licitaciones", incluye: e => !esTerminada(e) && estaEnLicitaciones(e),
    muestra: "En trámite y hoy en el departamento (sector Licitaciones).", orden: ORDEN_COMUN },
  { id: "fuera", etiqueta: "Fuera de Licitaciones", incluye: e => !esTerminada(e) && !!String(e.sector || "").trim() && !estaEnLicitaciones(e),
    muestra: "En trámite y hoy en otro sector (el sector no es Licitaciones).", orden: ORDEN_COMUN },
  { id: "terminados", etiqueta: "Concluidos y archivados", incluye: esTerminada,
    muestra: "Convocatoria Concluida o Archivada: ya terminaron y no cuentan días en el sector.", orden: ORDEN_COMUN },
  // Para que la jefa de la Subdirección asigne lo pendiente.
  { id: "sinAsignar", etiqueta: "Sin asignar", incluye: e => !esTerminada(e) && !String(e.agente || "").trim(), soloJefa: true,
    muestra: "En trámite y sin agente: los que falta asignar.", orden: ORDEN_COMUN },
];
// Solo para la jefa y el jefe del departamento; no lista expedientes.
// Análisis y Presupuesto, ocultos por ahora: con true vuelven a aparecer.
const MOSTRAR_ANALISIS_Y_PRESUPUESTO = false;
const SOLAPA_ANALISIS = { id: "analisis", etiqueta: "Análisis", incluye: () => true };
// Igual: qué expedientes encuadran en cada título del presupuesto de bienes de uso.
const SOLAPA_PRESUPUESTO = { id: "presupuesto", etiqueta: "Presupuesto " + PRESUPUESTO_LICITACIONES.anio, incluye: () => true };
// Los expedientes como los usa PresupuestoBienesDeUso (la partida, ya resuelta; el rubro, de subtítulo).
const paraPresupuesto = e => ({ ...e, partida: partidaDe(e), bloque: e.rubro || "", fechaUltimoMov: fechaISO(e.fechaUltimoMov) });
const textoPresupuesto = e => (e.objeto || "") + " " + (e.rubro || "");

// `resoluciones`: { [id]: para qué está o estuvo en Resoluciones } y
// `contrataciones`: { [id]: sus N° de contratación allá }; sin ellos (no
// se pudo consultar), esas columnas quedan vacías.
// `actas`: { [id]: ["333/2026", ...] }: un link a las actas de apertura
// por cada N° de contratación, en columnas ACTA DE APERTURA 1, 2...
// `resultados`: { [id]: { tipos, detalle } } fracasos, desiertas, revocadas,
// parciales (de Resoluciones y de las observaciones).
const URL_ACTAS_APERTURA = "https://srpcm.pjn.gov.ar/actas_apertura?filters[search]=";
function exportarExcel(filas, solapa, resoluciones, contrataciones, actas = {}, resultados) {
  const maxActas = Math.max(0, ...filas.map(e => actas[e.id]?.length || 0));
  const columnasActas = Array.from({ length: maxActas }, (_, i) => "ACTA DE APERTURA" + (maxActas > 1 ? " " + (i + 1) : ""));
  const datos = [
    ["EXP", "JURISDICCION", "ORGANISMO", "DOMICILIO", "RUBRO", "PARTIDA (INCISO 4)", "OBJETO", "MONTO", "PLAZO DE EJECUCION (DH)", "ENCUADRE",
      "ULTIMO MOVIMIENTO", "DIAS EN EL SECTOR", "SECTOR", "ESTADO INTERNO", "ESTADO CONVOCATORIA", "RESOLUCION CONV.", "MOTIVO", "DETALLE DEL MOTIVO", "DEMORADO EN", "DEMORADO DESDE", "ORDEN DE COMPRA", "OBSERVACIONES", "AGENTE",
      "PASE A LA FIRMA", "PRIORITARIO", "TIPO DE RESOLUCION (EN RESOLUCIONES)", "N° DE CONTRATACION (RESOLUCIONES)",
      "FRACASOS / DESIERTAS / REVOCADAS / PARCIALES", "DONDE FIGURA", ...columnasActas],
    ...filas.map(e => [
      e.exp, e.jurisdiccion || "", e.organismo || "", e.domicilio || "", e.rubro || "", etiquetaPartida(partidaDe(e)), e.objeto, e.monto || "", e.plazoEjecucion || "",
      e.encuadre || "", fecha(e.fechaUltimoMov), diasEnSectorLicitacion(e) ?? "", e.sector || "", e.estadoInterno || "",
      e.estadoConvocatoria || "", e.resolucionConv || "", e.motivoResolucion || "", e.motivoDetalle || "", e.frenadoDonde || "", e.frenadoDesde ? fecha(e.frenadoDesde) : "", noLlevaOrdenCompra(e.encuadre) ? NO_LLEVA_OC : e.ordenCompra || "", [e.observaciones, resultados?.[e.id]?.deResoluciones].filter(Boolean).join(" // "), e.agente || "", e.paseFirma ? fecha(e.paseFirma) : "",
      e.enPlanObras ? "SI (PLAN DE OBRAS)" : e.prioritario ? "SI" : "",
      resoluciones ? resoluciones[e.id] || "No pasó por Resoluciones" : "",
      contrataciones?.[e.id] || "",
      resultados?.[e.id]?.tipos.join(", ") || "", resultados?.[e.id]?.detalle || "",
      ...columnasActas.map((_, i) => (actas[e.id]?.[i] ? URL_ACTAS_APERTURA + encodeURIComponent(actas[e.id][i]) : "")),
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(datos);
  // Los links, clickeables.
  const primeraActa = datos[0].length - maxActas;
  datos.slice(1).forEach((fila, i) => columnasActas.forEach((_, j) => {
    const url = fila[primeraActa + j];
    const celda = ws[XLSX.utils.encode_cell({ r: i + 1, c: primeraActa + j })];
    if (url && celda) celda.l = { Target: url, Tooltip: "Acta de apertura " + actas[filas[i].id][j] };
  }));
  ws["!cols"] = [16, 30, 30, 30, 16, 26, 50, 18, 16, 14, 12, 8, 14, 12, 22, 18, 36, 40, 24, 12, 50, 10, 12, 12, 60, 30, 30, 80, ...columnasActas.map(() => 60)].map(wch => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Licitaciones");
  XLSX.writeFile(wb, "licitaciones-" + (solapa === "general" ? "" : solapa + "-") + hoyLocalISO() + ".xlsx");
}

// Sistema del Departamento de Licitaciones: la planilla de seguimiento y
// control de licitaciones. La jefa de la Subdirección también lo usa.
export default function PanelLicitaciones({ sesion, mostrarToast, solapaInicial }) {
  // La jefa de la Subdirección asigna agentes y marca prioridades.
  const esJefa = sesion.email === EMAIL_JEFA_SUBDIRECCION;
  // El análisis lo ven la jefa y el jefe del departamento (rol admin).
  const esJefe = esJefa || (sesion.departamentoSlug === SLUG_LICITACIONES && sesion.rol === "admin");
  const [expedientes, setExpedientes] = useState(null);
  // Lo que viene de Resoluciones (para el Excel y el filtro de resultados):
  // null mientras se consulta; false si no se pudo.
  const [cruce, setCruce] = useState(null);
  const [f, setF] = useState(filtroVacio);
  const [solapa, setSolapa] = useState(solapaInicial || "general");
  const [form, setForm] = useState(null); // null | "nuevo" | id del expediente
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(OPCIONES_POR_PAGINA[0]);
  // Columnas que cada uno ocultó con la flechita del encabezado (quedan
  // guardadas en este navegador).
  const [ocultas, setOcultas] = useState([]);
  useEffect(() => {
    try { setOcultas(JSON.parse(localStorage.getItem(CLAVE_OCULTAS)) || []); } catch {}
  }, []);
  function cambiarOcultas(nuevas) {
    setOcultas(nuevas);
    try { localStorage.setItem(CLAVE_OCULTAS, JSON.stringify(nuevas)); } catch {}
  }
  // Cambiar un filtro o la solapa vuelve a la primera página.
  function set(campo, valor) { setF(prev => ({ ...prev, [campo]: valor })); setPagina(0); }
  const hayFiltros = Object.entries(f).some(([k, v]) => v !== filtroVacio()[k]);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const res = await fetch("/api/licitaciones");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Error del servidor (" + res.status + "). Probá recargar la página.");
        if (activo) setExpedientes(data.expedientes || []);
      } catch (err) {
        if (activo) { setExpedientes([]); mostrarToast(err.message || "No se pudieron cargar los expedientes"); }
      }
    })();
    (async () => {
      try {
        const res = await fetch("/api/licitaciones/resoluciones");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error();
        if (activo) setCruce(data);
      } catch {
        if (activo) setCruce(false);
      }
    })();
    return () => { activo = false; };
    // Solo al montar: mostrarToast del Dashboard cambia en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lista = expedientes || [];
  // Opciones de cada filtro: la lista base más lo que ya está cargado.
  const opciones = useMemo(() => {
    const de = (campo, base) => alfabetico(new Set([...base, ...lista.map(e => e[campo]).filter(Boolean)]));
    return {
      jurisdiccion: de("jurisdiccion", []),
      rubro: de("rubro", RUBROS_LICITACIONES),
      resultado: [FILTRO_CUALQUIER_RESULTADO, ...RESULTADOS_LICITACION],
      partida: [FILTRO_BIENES_DE_USO, ...Object.keys(PARTIDAS_INCISO_4).map(etiquetaPartida), etiquetaPartida(NO_ES_BIEN_DE_USO)],
      anio: [...new Set(lista.map(anioExpediente).filter(Boolean))].sort((a, b) => b.localeCompare(a)),
      anioMov: [...new Set(lista.map(e => fechaISO(e.fechaUltimoMov).slice(0, 4)).filter(Boolean))].sort((a, b) => b.localeCompare(a)),
      encuadre: de("encuadre", ENCUADRES_LICITACIONES),
      sector: de("sector", SECTORES_LICITACIONES),
      estadoInterno: de("estadoInterno", ESTADOS_INTERNOS_LICITACIONES),
      estadoConvocatoria: de("estadoConvocatoria", ESTADOS_CONVOCATORIA_LICITACIONES),
      agente: de("agente", AGENTES_LICITACIONES),
    };
  }, [lista]);

  const conAnalisis = esJefe && MOSTRAR_ANALISIS_Y_PRESUPUESTO;
  const solapas = [...SOLAPAS.filter(s => !s.soloJefa || esJefa), ...(conAnalisis ? [SOLAPA_ANALISIS, SOLAPA_PRESUPUESTO] : [])];
  const enAnalisis = solapa === SOLAPA_ANALISIS.id && conAnalisis;
  const enPresupuesto = solapa === SOLAPA_PRESUPUESTO.id && conAnalisis;
  const listaPresupuesto = useMemo(() => (enPresupuesto ? lista.map(paraPresupuesto) : []), [lista, enPresupuesto]);
  const deLaSolapa = useMemo(() => lista.filter((SOLAPAS.find(s => s.id === solapa) || SOLAPAS[0]).incluye), [lista, solapa]);
  // En Concluidos y archivados no se cuentan días en el sector.
  const enTerminados = solapa === "terminados";
  const filas = useMemo(() => deLaSolapa.filter(e => {
    if (f.exp && !norm(e.exp).includes(norm(expParaBuscar(f.exp)))) return false;
    if (f.objeto && !norm(e.objeto + " " + (e.organismo || "") + " " + (e.observaciones || "")).includes(norm(f.objeto))) return false;
    if (f.anio && anioExpediente(e) !== f.anio) return false;
    if (f.anioMov && fechaISO(e.fechaUltimoMov).slice(0, 4) !== f.anioMov) return false;
    if (f.rubro && e.rubro !== f.rubro) return false;
    if (f.partida === FILTRO_BIENES_DE_USO ? !esBienDeUso(e) : f.partida && etiquetaPartida(partidaDe(e)) !== f.partida) return false;
    if (f.resultado) {
      const tipos = cruce?.resultados?.[e.id]?.tipos || [];
      if (f.resultado === FILTRO_CUALQUIER_RESULTADO ? !tipos.length : !tipos.includes(f.resultado)) return false;
    }
    if (f.resolucionConv && e.resolucionConv !== f.resolucionConv) return false;
    for (const campo of ["jurisdiccion", "encuadre", "sector", "estadoInterno", "estadoConvocatoria"]) {
      if (f[campo] && e[campo] !== f[campo]) return false;
    }
    // SIN_AGENTE (botones por agente): los que no tienen asignado.
    if (f.agente && (f.agente === SIN_AGENTE ? String(e.agente || "").trim() : e.agente !== f.agente)) return false;
    return true;
  }).sort(compararLicitaciones), [deLaSolapa, f, cruce]);

  // El Excel suma, de Resoluciones, para qué está o estuvo cada expediente.
  async function exportar() {
    try {
      let data = cruce;
      if (!data) {
        const res = await fetch("/api/licitaciones/resoluciones");
        data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error);
        setCruce(data);
      }
      exportarExcel(filas, solapa, data.resoluciones, data.contrataciones, data.actas, data.resultados);
    } catch {
      mostrarToast("No se pudo traer lo de Resoluciones: el Excel sale sin esa columna completa");
      exportarExcel(filas, solapa);
    }
  }

  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const filasPagina = filas.slice(paginaActual * porPagina, (paginaActual + 1) * porPagina);

  const seleccionado = form && form !== "nuevo" ? lista.find(e => e.id === form) : null;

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
    const data = seleccionado
      ? await enviar("/api/licitaciones/" + seleccionado.id, "PUT", datos)
      : await enviar("/api/licitaciones", "POST", datos);
    if (data.error) return data;
    setExpedientes(prev => seleccionado ? prev.map(e => (e.id === data.expediente.id ? data.expediente : e)) : [...prev, data.expediente]);
    setForm(null);
    mostrarToast(seleccionado ? "Expediente actualizado" : "Expediente " + data.expediente.exp + " cargado");
  }

  // Cambio rápido desde la tabla: sector o estados (el departamento),
  // asignación o prioridad (la jefa). Se muestra al instante; si el
  // servidor lo rechaza, se vuelve atrás.
  async function cambiarRapido(e, cambios) {
    const anteriores = Object.fromEntries(Object.keys(cambios).map(k => [k, e[k]]));
    setExpedientes(prev => prev.map(x => (x.id === e.id ? { ...x, ...cambios } : x)));
    const data = await enviar("/api/licitaciones/" + e.id, "PATCH", cambios);
    if (data.error) {
      setExpedientes(prev => prev.map(x => (x.id === e.id ? { ...x, ...anteriores } : x)));
      mostrarToast(data.error);
      return;
    }
    setExpedientes(prev => prev.map(x => (x.id === data.expediente.id ? data.expediente : x)));
    const [campo, valor] = Object.entries(cambios)[0];
    mostrarToast(campo === "prioritario"
      ? (valor ? e.exp + " marcado como prioritario" : e.exp + " ya no es prioritario")
      : campo === "agente"
        ? e.exp + " asignado a " + (valor || "nadie")
        : e.exp + ": " + ETIQUETA_CAMPO[campo] + " → " + (valor || "sin definir"));
  }

  async function eliminar() {
    const data = await enviar("/api/licitaciones/" + seleccionado.id, "DELETE");
    if (data.error) { mostrarToast(data.error); return; }
    setExpedientes(prev => prev.filter(e => e.id !== seleccionado.id));
    setForm(null);
    mostrarToast("Expediente eliminado");
  }

  if (expedientes === null) {
    return <div className="py-16 text-center text-sm text-slate-500">Cargando expedientes...</div>;
  }
  // Para la jefa, sector y estados son texto: la celda abre la ficha.
  const celdaRapida = esJefa ? undefined : ev => ev.stopPropagation();
  const deSolapa = SOLAPAS.find(s => s.id === solapa) || SOLAPAS[0];
  // Columnas de la tabla: título, filtro (segunda fila del encabezado) y celda.
  const columnas = [
    { t: "Exp.", w: "w-[140px]",
      filtro: <input value={f.exp} onChange={e => set("exp", e.target.value)} placeholder="Buscar" className={CLASE_INPUT} />,
      celda: e => (
        <td className="py-2.5 px-3 whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            {esJefa && <EstrellaPrioridad prioritario={e.prioritario} onClick={() => cambiarRapido(e, { prioritario: !e.prioritario })} />}
            <span className="font-mono font-semibold text-slate-900 max-w-[190px] whitespace-normal break-words" title={e.exp}>{e.exp}</span>
          </div>
          <EtiquetasPrioridad expediente={e} />
          {/* La resolución de la convocatoria y los fracasos / desiertas no se
              muestran acá: están en la columna Estado convocatoria y en la ficha. */}
          {esFrenado(e.resolucionConv) && (
            <span className="block mt-0.5 max-w-[190px] whitespace-normal text-[10px] text-yellow-900">{textoFrenado(e.frenadoDonde, e.frenadoDesde, hoyLocalISO())}</span>
          )}
        </td>
      ) },
    { t: "Jurisdicción", w: "w-[200px]", filtro: <FiltroColumna valor={f.jurisdiccion} etiqueta="Todas" opciones={opciones.jurisdiccion} onChange={v => set("jurisdiccion", v)} />,
      celda: e => <td className="py-2.5 px-3"><span className="line-clamp-2" title={e.jurisdiccion || ""}>{e.jurisdiccion || "-"}</span></td> },
    { t: "Organismo",
      celda: e => <td className="py-2.5 px-3"><span className="line-clamp-2" title={e.organismo || ""}>{e.organismo || "-"}</span></td> },
    { t: "Rubro", w: "w-[150px]",
      filtro: <FiltroColumna valor={f.rubro} etiqueta="Todos" opciones={opciones.rubro} onChange={v => set("rubro", v)} />,
      celda: e => (
        <td className="py-2.5 px-3 whitespace-nowrap">
          {e.rubro || "-"}
          {esBienDeUso(e) && (
            <span title={etiquetaPartida(partidaDe(e))} className="block mt-1 w-fit text-[10px] font-semibold px-1.5 py-0.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-800">
              {partidaDe(e)} · Bien de uso
            </span>
          )}
        </td>
      ) },
    { t: "Objeto", w: "w-[240px]",
      filtro: <input value={f.objeto} onChange={e => set("objeto", e.target.value)} placeholder="Buscar" className={CLASE_INPUT} />,
      celda: e => <td className="py-2.5 px-3"><span className="line-clamp-2" title={e.objeto}>{e.objeto}</span></td> },
    { t: "Encuadre", w: "w-[130px]", filtro: <FiltroColumna valor={f.encuadre} etiqueta="Todos" opciones={opciones.encuadre} onChange={v => set("encuadre", v)} />,
      celda: e => <td className="py-2.5 px-3 whitespace-nowrap">{e.encuadre || "-"}</td> },
    // En Concluidos y archivados no se cuentan días en el sector.
    !enTerminados && { t: "Días en sector",
      celda: e => {
        const dias = diasEnSectorLicitacion(e);
        return (
          <td className="py-2.5 px-3">
            {dias != null ? (
              <span className={"text-[11px] font-medium px-2 py-0.5 rounded border whitespace-nowrap " + ALERTA_ESTILO[alertaDias(dias)]}>{dias} día{dias !== 1 ? "s" : ""}</span>
            ) : "-"}
          </td>
        );
      } },
    { t: "Sector", w: "w-[150px]", filtro: <FiltroColumna valor={f.sector} etiqueta="Todos" opciones={opciones.sector} onChange={v => set("sector", v)} />,
      celda: e => (
        <td className="py-2.5 px-3" onClick={celdaRapida}>
          {esJefa
            ? <span className="font-medium text-slate-900">{e.sector || "-"}</span>
            : <SelectRapido valor={e.sector} opciones={SECTORES_LICITACIONES} onChange={v => cambiarRapido(e, { sector: v })} fuerte />}
        </td>
      ) },
    { t: "Estado interno", w: "w-[130px]", filtro: <FiltroColumna valor={f.estadoInterno} etiqueta="Todos" opciones={opciones.estadoInterno} onChange={v => set("estadoInterno", v)} />,
      celda: e => (
        <td className="py-2.5 px-3" onClick={celdaRapida}>
          {esJefa ? (e.estadoInterno || "-") : <SelectRapido valor={e.estadoInterno} opciones={ESTADOS_INTERNOS_LICITACIONES} onChange={v => cambiarRapido(e, { estadoInterno: v })} />}
        </td>
      ) },
    { t: "Estado convocatoria", w: "w-[190px]",
      filtro: <FiltroColumna valor={f.estadoConvocatoria} etiqueta="Todos" opciones={opciones.estadoConvocatoria} onChange={v => set("estadoConvocatoria", v)} />,
      celda: e => (
        <td className="py-2.5 px-3" onClick={celdaRapida}>
          {esJefa ? (e.estadoConvocatoria || "-") : <SelectRapido valor={e.estadoConvocatoria} opciones={ESTADOS_CONVOCATORIA_LICITACIONES} onChange={v => cambiarRapido(e, { estadoConvocatoria: v })} />}
          {/* La resolución de la convocatoria y su motivo se cargan en la ficha. */}
        </td>
      ) },
    { t: "Último mov.",
      celda: e => <td className="py-2.5 px-3 whitespace-nowrap">{fecha(e.fechaUltimoMov)}</td> },
    { t: "Pase a la firma",
      celda: e => <td className="py-2.5 px-3 whitespace-nowrap">{fecha(e.paseFirma)}</td> },
  ].filter(Boolean);
  const visibles = columnas.filter(c => !ocultas.includes(c.t));

  return (
    <div className="space-y-4">
    <ResumenAgentes lista={lista} onElegir={a => { setSolapa("enDepto"); setF({ ...filtroVacio(), agente: a }); setPagina(0); }} />
    <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
      {solapas.map(s => (
        <button
          key={s.id}
          type="button"
          onClick={() => {
            setSolapa(s.id); setPagina(0);
            // Ahí no están los botones de agente: no queda un agente elegido escondido.
            if (s.id === "general") setF(prev => ({ ...prev, agente: "" }));
          }}
          className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1.5 whitespace-nowrap " +
            (solapa === s.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          {s.etiqueta}
          {s !== SOLAPA_ANALISIS && s !== SOLAPA_PRESUPUESTO && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
              {lista.filter(s.incluye).length}
            </span>
          )}
        </button>
      ))}
    </div>
    {enPresupuesto ? (
      <PresupuestoBienesDeUso cuadro="licitaciones" presupuesto={PRESUPUESTO_LICITACIONES} lista={listaPresupuesto} textoDe={textoPresupuesto}
        onAbrir={setForm} archivo="licitaciones-presupuesto" />
    ) : enAnalisis ? (
      <AnalisisLicitaciones lista={lista} motivosResoluciones={cruce ? cruce.motivos : undefined} onAbrir={setForm} />
    ) : (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/60">
      {/* Arriba, en una fila: título, cantidad y botones. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{deSolapa.etiqueta}</h3>
          <span className="text-[11px] text-slate-500">{filas.length} de {deLaSolapa.length} expediente{deLaSolapa.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="flex items-center gap-3">
          {hayFiltros && (
            <button type="button" onClick={() => { setF(filtroVacio()); setPagina(0); }} className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900">
              <X size={12} /> Limpiar filtros
            </button>
          )}
          <button type="button" onClick={exportar} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
            <Download size={14} /> Exportar a Excel
          </button>
          <button type="button" onClick={() => setForm("nuevo")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800">
            <Plus size={14} /> Cargar expediente
          </button>
        </div>
      </div>
      {/* Debajo: qué muestra la solapa y cómo está ordenada. */}
      <p className="mt-2 text-xs text-slate-600"><span className="font-medium text-slate-700">Muestra:</span> {deSolapa.muestra}</p>
      <p className="text-xs text-slate-600"><span className="font-medium text-slate-700">Orden:</span> {deSolapa.orden}</p>
      {/* En General no hace falta filtrar por agente. */}
      {solapa !== "general" && (
        <BotonesPorAgente expedientes={deLaSolapa} base={AGENTES_LICITACIONES} elegido={f.agente} onElegir={v => set("agente", f.agente === v ? "" : v)} />
      )}
      {/* Las columnas ocultas, para volver a mostrarlas. */}
      {ocultas.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-medium text-slate-700">Columnas ocultas:</span>
          {columnas.filter(c => ocultas.includes(c.t)).map(c => (
            <button key={c.t} type="button" onClick={() => cambiarOcultas(ocultas.filter(t => t !== c.t))} title="Mostrar la columna"
              className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:text-slate-900">
              <ChevronRight size={11} /> {c.t}
            </button>
          ))}
          <button type="button" onClick={() => cambiarOcultas([])} className="font-medium text-slate-500 hover:text-slate-900 underline">Mostrar todas</button>
        </div>
      )}
      </div>

      <div className="overflow-x-auto">
        {/* El ancho mínimo baja a medida que se ocultan columnas. */}
        <table className="w-full text-sm" style={{ minWidth: visibles.length * 120 }}>
          <thead>
            <tr className="text-left border-b border-slate-100 bg-slate-50/40 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              {visibles.map(c => (
                <th key={c.t} className="pt-2 px-3">
                  <div className="flex items-center gap-1">
                    {c.t}
                    {/* Con una sola visible no se puede ocultar más. */}
                    {visibles.length > 1 && (
                      <button type="button" onClick={() => cambiarOcultas([...ocultas, c.t])} title="Ocultar la columna"
                        className="p-0.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-200/70">
                        <ChevronLeft size={12} />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
            <tr className="text-left border-b border-slate-100 bg-slate-50/40">
              {visibles.map(c => c.filtro
                ? <th key={c.t} className={"py-2 px-3 align-top space-y-1.5 " + c.w}>{c.filtro}</th>
                : <th key={c.t} className="py-2 px-3" />)}
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr><td colSpan={visibles.length} className="py-10 text-center text-sm text-slate-500">No hay expedientes con esos filtros.</td></tr>
            ) : filasPagina.map(e => (
              <tr key={e.id} onClick={() => setForm(e.id)} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60 cursor-pointer align-top text-xs text-slate-700">
                {visibles.map(c => <Fragment key={c.t}>{c.celda(e)}</Fragment>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacion total={filas.length} pagina={paginaActual} porPagina={porPagina}
        onPagina={setPagina} onPorPagina={n => { setPorPagina(n); setPagina(0); }} />
    </div>
    )}

      {form && (
        <FormularioLicitacion
          key={form}
          inicial={seleccionado}
          resultado={seleccionado && cruce ? cruce.resultados?.[seleccionado.id] : undefined}
          motivoResoluciones={seleccionado && cruce ? cruce.motivos?.[seleccionado.id] : undefined}
          esJefa={esJefa}
          onCerrar={() => setForm(null)}
          onGuardar={guardar}
          onEliminar={eliminar}
        />
      )}
    </div>
  );
}
