"use client";

import { useState } from "react";
import { Search, LogOut, ChevronDown, FileText, Landmark, Mic, Shield, Newspaper, Phone, Globe, ExternalLink, User, Contact, FileDown, BarChart3, Building2, CalendarClock, Table2, Gavel, LayoutDashboard, FileCheck, Wrench, ShoppingCart, ClipboardList, History, Users, Map as IconoMapa } from "lucide-react";
import { descargarArchivoBase64 } from "@/lib/utils";
import { FORMULARIO_FALTAS_BASE64, EMAIL_CONTROL_SERVICIOS } from "@/lib/constants";
import { SLUG_RESOLUCIONES, EMAIL_JEFA_SUBDIRECCION } from "@/lib/resoluciones";
import { SLUG_LICITACIONES } from "@/lib/licitaciones";
import { SLUG_ORDENES_COMPRA } from "@/lib/ordenesCompra";
import NotificacionesResoluciones from "./NotificacionesResoluciones";
// Secciones del navbar de Resoluciones y Licitaciones. "expedientes" es
// su panel. La jefa de la Subdirección tiene el suyo (NavJefa). Las de
// `soloResoluciones` no van en Licitaciones ni Órdenes de Compra; las de
// `ocultaEnLicitaciones`, no van en Licitaciones.
const SECCIONES_RESOLUCIONES = [
  { vista: "expedientes", etiqueta: "Panel" },
  { vista: "informeDia", etiqueta: "Informe del día", Icono: ClipboardList, soloResoluciones: true },
  { vista: "valorModular", etiqueta: "Valor Modular", Icono: Landmark },
  { vista: "mapaJudicial", etiqueta: "Mapa judicial", Icono: IconoMapa },
  { vista: "listadoTelefonos", etiqueta: "Listado de Teléfonos", Icono: Phone },
  { vista: "cuadroCronologico", etiqueta: "Cuadro cronológico", Icono: Table2, ocultaEnLicitaciones: true },
];

// Navbar de la jefa de la Subdirección: sus áreas de trabajo, y las
// herramientas de consulta agrupadas en un menú.
const AREAS_JEFA = [
  { vista: "inicio", etiqueta: "Inicio", Icono: LayoutDashboard },
  { vista: "expedientes", etiqueta: "Resoluciones", Icono: FileCheck },
  { vista: "licitaciones", etiqueta: "Licitaciones", Icono: Gavel },
  { vista: "ordenesCompra", etiqueta: "Órdenes de Compra", Icono: ShoppingCart },
  { vista: "planObras", etiqueta: "Plan de Obras 2026", Icono: Building2 },
  { vista: "informeDia", etiqueta: "Informe del día", Icono: ClipboardList },
  { vista: "graficosResoluciones", etiqueta: "Análisis", Icono: BarChart3 },
];
const HERRAMIENTAS_JEFA = [
  { vista: "valorModular", etiqueta: "Valor Modular", Icono: Landmark },
  { vista: "mapaJudicial", etiqueta: "Mapa judicial", Icono: IconoMapa },
  { vista: "listadoTelefonos", etiqueta: "Listado de Teléfonos", Icono: Phone },
  { vista: "cuadroCronologico", etiqueta: "Cuadro cronológico", Icono: Table2 },
];

function NavJefa({ vista, setVista }) {
  const [abierto, setAbierto] = useState(false);
  const herramientaActiva = HERRAMIENTAS_JEFA.find(h => h.vista === vista);
  const pestana = activa =>
    "h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap " +
    (activa ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800");
  return (
    <div className="px-4 sm:px-6 lg:px-8 flex items-center gap-1 h-11 border-t border-slate-100">
      <div className="flex items-center gap-1 h-full overflow-x-auto">
        {AREAS_JEFA.map(({ vista: v, etiqueta, Icono }) => (
          <button key={v} onClick={() => setVista(v)} className={pestana(vista === v)}>
            <Icono size={13} /> {etiqueta}
          </button>
        ))}
      </div>
      <div className="relative h-full ml-auto pl-2 border-l border-slate-100">
        <button onClick={() => setAbierto(a => !a)} className={pestana(!!herramientaActiva)}>
          <Wrench size={13} /> {herramientaActiva ? herramientaActiva.etiqueta : "Herramientas"}
          <ChevronDown size={13} className={"transition-transform " + (abierto ? "rotate-180" : "")} />
        </button>
        {abierto && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setAbierto(false)} />
            <div className="absolute right-0 top-full mt-0.5 w-56 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
              {HERRAMIENTAS_JEFA.map(({ vista: v, etiqueta, Icono }) => (
                <button key={v} onClick={() => { setVista(v); setAbierto(false); }}
                  className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                    (vista === v ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}>
                  <Icono size={14} className="text-slate-400" /> {etiqueta}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function TopBar({ sesion, onLogout, busqueda, setBusqueda, vista, setVista, mostrarToast }) {
  const [variosAbierto, setVariosAbierto] = useState(false);
  const [informesAbierto, setInformesAbierto] = useState(false);
  const [publicacionesAbierto, setPublicacionesAbierto] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [usuarioAbierto, setUsuarioAbierto] = useState(false); // menú del nombre de usuario
  const esInformaticaYVarios = sesion.departamentoSlug === "informatica-y-varios";
  const esMesaDeEntradas = sesion.departamentoSlug === "mesa-de-entradas";
  // El usuario del panel de control de Servicios solo ve su panel: sin
  // buscador ni secciones. Resoluciones (un sistema aparte) tampoco tiene
  // buscador y tiene sus propias secciones (ver SECCIONES_RESOLUCIONES).
  const esResoluciones = sesion.departamentoSlug === SLUG_RESOLUCIONES;
  const esLicitaciones = sesion.departamentoSlug === SLUG_LICITACIONES;
  // Licitaciones y Órdenes de Compra son otros sistemas aparte, con las
  // mismas secciones.
  const conSecciones = esResoluciones || [SLUG_LICITACIONES, SLUG_ORDENES_COMPRA].includes(sesion.departamentoSlug);
  const soloSuPanel = sesion.email === EMAIL_CONTROL_SERVICIOS || conSecciones;
  const vistasVarios = ["cotizadorTaquigrafico", "cotizadorPolicia", "cotizadorAvisos"];
  const variosActivo = vistasVarios.includes(vista);
  const vistasInformes = esInformaticaYVarios ? ["informePoliciaAdicional", "informeOrganismos"] : ["informeServicios"];
  const informesActivo = vistasInformes.includes(vista);
  // La jefa supervisa toda la Subdirección, no solo Resoluciones.
  const esJefa = sesion.email === EMAIL_JEFA_SUBDIRECCION;
  const nombreArea = esJefa ? "Subdirección de Contrataciones" : sesion.departamentoNombre || "Informática y Varios";
  const inicialesDepto = (esJefa ? "Subdirección Contrataciones" : sesion.departamentoNombre || "Informática y Varios")
    .split(/\s+/).filter(p => !["y", "de"].includes(p.toLowerCase())).map(p => p[0]).join("").slice(0, 2).toUpperCase();

  function accederLegajo() {
    setPerfilAbierto(false);
    mostrarToast("Accediendo a tu legajo... (pendiente de conectar con el sistema de RR.HH.)");
  }

  function descargarFormularioFaltas() {
    setPerfilAbierto(false);
    descargarArchivoBase64(FORMULARIO_FALTAS_BASE64, "Formulario_Faltas_Personal.doc", "application/msword");
    mostrarToast("Formulario de faltas descargado");
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center font-semibold text-xs">{inicialesDepto}</div>
          <div className="hidden sm:block leading-tight">
            <div className="text-sm font-semibold text-slate-900">{nombreArea}</div>
            <div className="text-[11px] text-slate-500">{esJefa ? "Jefatura · Panel de control" : "Autogestión de expedientes"}</div>
          </div>
        </div>

        {vista === "expedientes" && !soloSuPanel && (
          <div className="flex-1 max-w-md relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder={esMesaDeEntradas ? "Buscar por N° expediente, carátula, fuero, sector u observaciones..." : "Buscar por N° expediente, objeto, adjudicatario u organismo..."}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-800 focus:bg-white"
            />
          </div>
        )}
        {(vista !== "expedientes" || soloSuPanel) && <div className="flex-1" />}

        <div className="ml-auto flex items-center gap-3 shrink-0">
          {/* Campana de Resoluciones: Resoluciones recibe lo que hace la jefa
              de la Subdirección; la jefa, los expedientes nuevos para asignar. */}
          {esResoluciones && <NotificacionesResoluciones paraJefa={sesion.email === EMAIL_JEFA_SUBDIRECCION} />}
          {/* Nombre y cargo: abren el menú del usuario (ahí está Cerrar
              sesión). En pantallas angostas, un ícono en su lugar. */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUsuarioAbierto(v => !v)}
              className="flex items-center gap-1.5 text-right leading-tight rounded-md px-2 py-1 hover:bg-slate-50"
            >
              <User size={18} className="sm:hidden text-slate-600" />
              <span className="hidden sm:block">
                <span className="block text-sm font-medium text-slate-900">{sesion.nombre}</span>
                <span className="block text-[11px] text-slate-500 uppercase tracking-wide">{sesion.rolLabel}</span>
              </span>
              <ChevronDown size={14} className={"text-slate-400 transition-transform " + (usuarioAbierto ? "rotate-180" : "")} />
            </button>
            {usuarioAbierto && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setUsuarioAbierto(false)} />
                <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <div className="text-xs font-medium text-slate-900 truncate">{sesion.nombre}</div>
                    {sesion.email && <div className="text-[11px] text-slate-500 truncate">{sesion.email}</div>}
                  </div>
                  <button
                    onClick={() => { setUsuarioAbierto(false); descargarFormularioFaltas(); }}
                    className="w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-600"
                  >
                    <FileDown size={14} className="text-slate-400" /> Formulario de faltas (.doc)
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={() => { setUsuarioAbierto(false); onLogout(); }}
                    className="w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-red-50 text-red-700"
                  >
                    <LogOut size={14} /> Cerrar sesión
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {esJefa && <NavJefa vista={vista} setVista={setVista} />}

      {conSecciones && !esJefa && (
        <div className="px-4 sm:px-6 lg:px-8 flex items-center gap-1 h-11 border-t border-slate-100 overflow-x-auto">
          {SECCIONES_RESOLUCIONES.filter(s => (esResoluciones || !s.soloResoluciones) && !(esLicitaciones && s.ocultaEnLicitaciones)).map(({ vista: v, etiqueta, Icono }) => (
            <button
              key={v}
              onClick={() => setVista(v)}
              className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap " +
                (vista === v ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
            >
              {Icono && <Icono size={13} />} {etiqueta}
            </button>
          ))}
        </div>
      )}

      {!soloSuPanel && (
      <div className="px-4 sm:px-6 lg:px-8 flex items-center gap-1 h-11 border-t border-slate-100 relative">
        {esInformaticaYVarios && (
          <button
            onClick={() => { setVista("cuadroIyV"); setVariosAbierto(false); }}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors " +
              (vista === "cuadroIyV" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            Cuadro
          </button>
        )}
        <button
          onClick={() => { setVista("expedientes"); setVariosAbierto(false); }}
          title={esInformaticaYVarios ? "El panel de expedientes anterior (tarjetas)" : undefined}
          className={"h-full px-3 text-xs font-medium border-b-2 transition-colors " +
            (vista === "expedientes" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          {esInformaticaYVarios ? "Panel anterior" : "Expedientes"}
        </button>
        <button
          onClick={() => { setVista("valorModular"); setVariosAbierto(false); }}
          className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
            (vista === "valorModular" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          <Landmark size={13} /> Valor Modular
        </button>
        <button
          onClick={() => { setVista("mapaJudicial"); setVariosAbierto(false); }}
          className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
            (vista === "mapaJudicial" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          <IconoMapa size={13} /> Mapa judicial
        </button>
        {esInformaticaYVarios && (
          <button
            onClick={() => { setVista("custodiasPolicia"); setVariosAbierto(false); }}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
              (vista === "custodiasPolicia" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            <Shield size={13} /> Policía
          </button>
        )}
        <button
          onClick={() => { setVista("listadoTelefonos"); setVariosAbierto(false); }}
          className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
            (vista === "listadoTelefonos" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          <Phone size={13} /> Listado de Teléfonos
        </button>
        {sesion.rol === "soporte" && (
          <button
            onClick={() => { setVista("registroCambios"); setVariosAbierto(false); }}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
              (vista === "registroCambios" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            <History size={13} /> Registro de cambios
          </button>
        )}
        {sesion.rol === "soporte" && (
          <button
            onClick={() => { setVista("agentesResoluciones"); setVariosAbierto(false); }}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
              (vista === "agentesResoluciones" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            <Users size={13} /> Agentes de Resoluciones
          </button>
        )}
        <button
          onClick={() => { setVista("planillaCotizacion"); setVariosAbierto(false); }}
          className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
            (vista === "planillaCotizacion" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          <FileText size={13} /> Planilla
        </button>
        {!esInformaticaYVarios && !esMesaDeEntradas && (
          <button
            onClick={() => { setVista("aperturas"); setVariosAbierto(false); }}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
              (vista === "aperturas" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            <CalendarClock size={13} /> Aperturas
          </button>
        )}

        {esInformaticaYVarios && (
          <div className="relative h-full">
            <button
              onClick={() => setVariosAbierto(v => !v)}
              className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
                (variosActivo ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
            >
              Varios <ChevronDown size={13} className={"transition-transform " + (variosAbierto ? "rotate-180" : "")} />
            </button>

            {variosAbierto && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setVariosAbierto(false)} />
                <div className="absolute left-0 top-full mt-0.5 w-56 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
                  <button
                    onClick={() => { setVista("cotizadorTaquigrafico"); setVariosAbierto(false); }}
                    className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                      (vista === "cotizadorTaquigrafico" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                  >
                    <Mic size={14} className="text-slate-400" /> Cotizador taquigráfico
                  </button>
                  <button
                    onClick={() => { setVista("cotizadorPolicia"); setVariosAbierto(false); }}
                    className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                      (vista === "cotizadorPolicia" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                  >
                    <Shield size={14} className="text-slate-400" /> Cotizador policía adicional
                  </button>
                  <button
                    onClick={() => { setVista("cotizadorAvisos"); setVariosAbierto(false); }}
                    className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                      (vista === "cotizadorAvisos" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                  >
                    <Newspaper size={14} className="text-slate-400" /> Cotizador de avisos
                  </button>
                  <div className="px-3 py-2 text-[11px] text-slate-400">Más herramientas del área, próximamente</div>
                </div>
              </>
            )}
          </div>
        )}

        {!esMesaDeEntradas && (
        <div className="relative h-full">
          <button
            onClick={() => setInformesAbierto(v => !v)}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 " +
              (informesActivo ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}
          >
            <BarChart3 size={13} /> Informes <ChevronDown size={13} className={"transition-transform " + (informesAbierto ? "rotate-180" : "")} />
          </button>

          {informesAbierto && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setInformesAbierto(false)} />
              <div className="absolute left-0 top-full mt-0.5 w-60 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
                {esInformaticaYVarios ? (
                  <>
                    <button
                      onClick={() => { setVista("informePoliciaAdicional"); setInformesAbierto(false); }}
                      className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                        (vista === "informePoliciaAdicional" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                    >
                      <Shield size={14} className="text-slate-400" /> Policía Adicional
                    </button>
                    <button
                      onClick={() => { setVista("informeOrganismos"); setInformesAbierto(false); }}
                      className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                        (vista === "informeOrganismos" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                    >
                      <Building2 size={14} className="text-slate-400" /> Organismos
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => { setVista("informeServicios"); setInformesAbierto(false); }}
                    className={"w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 " +
                      (vista === "informeServicios" ? "text-slate-900 font-medium bg-slate-50" : "text-slate-600")}
                  >
                    <Building2 size={14} className="text-slate-400" /> Informe de Servicios
                  </button>
                )}
                <div className="px-3 py-2 text-[11px] text-slate-400">Más informes, próximamente</div>
              </div>
            </>
          )}
        </div>

        )}

        {esInformaticaYVarios && (
          <div className="relative h-full">
            <button
              onClick={() => setPublicacionesAbierto(v => !v)}
              className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 border-transparent text-slate-500 hover:text-slate-800"}
            >
              <Globe size={13} /> Publicaciones <ChevronDown size={13} className={"transition-transform " + (publicacionesAbierto ? "rotate-180" : "")} />
            </button>

            {publicacionesAbierto && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setPublicacionesAbierto(false)} />
                <div className="absolute left-0 top-full mt-0.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
                  <a
                    href="https://proveedores-cm.pjn.gov.ar/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setPublicacionesAbierto(false)}
                    className="w-full flex items-center justify-between gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-600"
                  >
                    <span className="flex items-center gap-2.5"><ExternalLink size={14} className="text-slate-400" /> Proveedores CM (Interno)</span>
                  </a>
                  <a
                    href="https://srpcm.pjn.gov.ar/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setPublicacionesAbierto(false)}
                    className="w-full flex items-center justify-between gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-600"
                  >
                    <span className="flex items-center gap-2.5"><ExternalLink size={14} className="text-slate-400" /> SRPCM (Externo)</span>
                  </a>
                </div>
              </>
            )}
          </div>
        )}

        <div className="relative h-full">
          <button
            onClick={() => setPerfilAbierto(v => !v)}
            className={"h-full px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 border-transparent text-slate-500 hover:text-slate-800"}
          >
            <User size={13} /> Mi Perfil <ChevronDown size={13} className={"transition-transform " + (perfilAbierto ? "rotate-180" : "")} />
          </button>

          {perfilAbierto && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setPerfilAbierto(false)} />
              <div className="absolute right-0 top-full mt-0.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1.5">
                <button
                  onClick={accederLegajo}
                  className="w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-600"
                >
                  <Contact size={14} className="text-slate-400" /> Mi legajo
                </button>
                <button
                  onClick={descargarFormularioFaltas}
                  className="w-full flex items-center gap-2.5 text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-600"
                >
                  <FileDown size={14} className="text-slate-400" /> Formulario de faltas (.doc)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      )}
    </header>
  );
}

