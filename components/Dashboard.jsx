"use client";

import { useState, useMemo, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { CheckCircle2, LayoutGrid, Table2, Trash2, Inbox } from "lucide-react";

import { HOY, ROL_USUARIO_LABEL, ENCUADRE_POR_TIPO_PARCHE, EMAIL_CONTROL_SERVICIOS } from "@/lib/constants";
import { diasRestantes, alerta, documentacionDeExpediente, fmtFecha, soloFechaLocal, esConvocatoriaFracasada } from "@/lib/utils";

// Prisma serializa las fechas como ISO ("2026-09-10T00:00:00.000Z"), pero los
// componentes hijos y utils esperan strings "YYYY-MM-DD". Además `documentacion`
// vacío debe caer al checklist por defecto (mismo comportamiento que antes).
function normalizarExpediente(e) {
  return {
    ...e,
    organismos: Array.isArray(e.organismos) ? e.organismos : e.organismo ? [e.organismo] : [],
    domiciliosRenglones: Array.isArray(e.domiciliosRenglones) ? e.domiciliosRenglones : [],
    fechaInicio: e.fechaInicio ? String(e.fechaInicio).slice(0, 10) : "",
    fechaVencimiento: e.fechaVencimiento ? String(e.fechaVencimiento).slice(0, 10) : "",
    fechaPublicacion: e.fechaPublicacion ? String(e.fechaPublicacion).slice(0, 10) : "",
    fechaApertura: e.fechaApertura ? String(e.fechaApertura).slice(0, 16) : "",
    creadoEn: e.creadoEn ? soloFechaLocal(e.creadoEn) : "",
    observaciones: Array.isArray(e.observaciones)
      ? e.observaciones.map((o) => ({ ...o, fecha: o.fecha ? soloFechaLocal(o.fecha) : "" }))
      : [],
    documentacion:
      Array.isArray(e.documentacion) && e.documentacion.length > 0 ? e.documentacion : undefined,
  };
}

// Resuelve a qué cadena entra un expediente nuevo según el N° de expediente
// antecedente que se haya cargado (usado tanto por "Cargar expediente" como
// por "Caratular"): si referencia a un Vigente O a un Parche (ambos son
// cobertura activa de la cadena, no algo ya cerrado), este pasa a ser su
// Renovación en trámite; si referencia a algo ya cerrado, pasa a ser el
// nuevo Vigente de esa cadena.
function resolverCadena(antecedenteExp, expedientes) {
  let cadenaId = "c" + Date.now();
  let rolNuevo = "vigente";
  let idVigenteAActualizar = null;
  let mensaje = "Expediente creado";
  let match = null;

  if (antecedenteExp && antecedenteExp.trim()) {
    match = expedientes.find(
      e => mismoExp(e.exp, antecedenteExp)
    );
    if (match) {
      cadenaId = match.cadenaId;
      if (match.rol === "vigente" || match.rol === "parche") {
        rolNuevo = "renovacion";
        idVigenteAActualizar = match.id;
        mensaje = "Renovación creada y vinculada a " + match.exp + " (que continúa en ejecución)";
      } else {
        rolNuevo = "vigente";
        mensaje = "Expediente creado y concatenado como Vigente de la cadena de " + match.exp;
      }
    }
  }
  return { cadenaId, rolNuevo, idVigenteAActualizar, mensaje, match };
}

import Login from "./Login";
import TopBar from "./TopBar";
import Resumen from "./Resumen";
import FiltroBar from "./FiltroBar";
import TarjetaExpediente from "./TarjetaExpediente";
import TarjetaGrupoServicios from "./TarjetaGrupoServicios";
import Masonry from "./Masonry";
import TablaExpedientesServicios from "./TablaExpedientesServicios";
import ModalCambiarSector from "./ModalCambiarSector";
import ModalEliminarTarjeta from "./ModalEliminarTarjeta";
import MesaDeEntradas from "./MesaDeEntradas";
import PanelControlServicios from "./PanelControlServicios";
import PanelResoluciones from "./PanelResoluciones";
import PanelLicitaciones from "./PanelLicitaciones";
import PanelCuadroIyV from "./PanelCuadroIyV";
import PanelOrdenesCompra from "./PanelOrdenesCompra";
import CuadroCronologico from "./CuadroCronologico";
import GraficosSubdireccion from "./GraficosSubdireccion";
import PlanObras from "./PlanObras";
import InformeDia from "./InformeDia";
import InicioSubdireccion from "./InicioSubdireccion";
import { SLUG_RESOLUCIONES, USUARIOS_RESOLUCIONES, EMAIL_JEFA_SUBDIRECCION, EVENTO_ABRIR_RESOLUCION } from "@/lib/resoluciones";
import { SLUG_LICITACIONES } from "@/lib/licitaciones";
import { SLUG_ORDENES_COMPRA } from "@/lib/ordenesCompra";
import ModalPendientesMesa from "./ModalPendientesMesa";
import ModalCambiarEstadoConvocatoria from "./ModalCambiarEstadoConvocatoria";
import PaginaExpediente from "./PaginaExpediente";
import FormularioExpediente from "./FormularioExpediente";
import CaratularExpediente from "./CaratularExpediente";
import ConfirmarRenovacion from "./ConfirmarRenovacion";
import ConfirmarUnificarRenovacion from "./ConfirmarUnificarRenovacion";
import GestionarProrroga from "./GestionarProrroga";
import GenerarParche from "./GenerarParche";
import RelanzarConvocatoria from "./RelanzarConvocatoria";
import CambiarFechaCorteLegitimoAbono from "./CambiarFechaCorteLegitimoAbono";
import GenerarContratacionFracasada from "./GenerarContratacionFracasada";
import ResolverAdjudicacion from "./ResolverAdjudicacion";
import CotizadorTaquigrafico from "./CotizadorTaquigrafico";
import CotizadorPolicia from "./CotizadorPolicia";
import CotizadorAvisos from "./CotizadorAvisos";
import ListadoTelefonos from "./ListadoTelefonos";
import MapaJudicial from "./MapaJudicial";
import PanelCustodias from "./PanelCustodias";
import RegistroCambios from "./RegistroCambios";
import AgentesResoluciones from "./AgentesResoluciones";
import PlanillaCotizacion from "./PlanillaCotizacion";
import ValorModular from "./ValorModular";
import InformePoliciaAdicional from "./InformePoliciaAdicional";
import InformeOrganismos from "./InformeOrganismos";
import InformeServicios from "./InformeServicios";
import Aperturas from "./Aperturas";
import { mismoExp } from "@/lib/numeroExpediente";

const VISTAS_EXCLUSIVAS_INFORMATICA_Y_VARIOS = [
  "cotizadorTaquigrafico", "cotizadorPolicia", "cotizadorAvisos",
  "informePoliciaAdicional", "informeOrganismos", "cuadroIyV", "custodiasPolicia",
];

const VISTAS_EXCLUIDAS_MESA_DE_ENTRADAS = ["aperturas", "informeServicios", "expedienteDetalle"];

// Resoluciones y Licitaciones solo tienen su panel ("expedientes"), Valor
// Modular, Teléfonos y el cuadro cronológico.
const VISTAS_RESOLUCIONES = ["expedientes", "valorModular", "mapaJudicial", "listadoTelefonos", "cuadroCronologico"];

export default function App() {
  const { data: session, status } = useSession();
  const sesion = session?.user
    ? {
        nombre: session.user.name,
        email: session.user.email,
        rol: session.user.rol,
        rolLabel: USUARIOS_RESOLUCIONES[session.user.email] || ROL_USUARIO_LABEL[session.user.rol] || session.user.rol,
        departamentoId: session.user.departamentoId,
        departamentoSlug: session.user.departamentoSlug,
        departamentoNombre: session.user.departamentoNombre,
      }
    : null;
  const [vista, setVista] = useState("expedientes"); // 'expedientes' | 'valorModular'
  // Solapa en la que abre el panel cuando se llega desde el Inicio de la
  // jefa; `n` lo vuelve a montar aunque se pida la misma.
  const [solapaPedida, setSolapaPedida] = useState(null);
  const esJefaSubdireccion = sesion?.email === EMAIL_JEFA_SUBDIRECCION;
  // La jefa entra a su Inicio, no a la planilla de Resoluciones.
  const [inicioListo, setInicioListo] = useState(false);
  useEffect(() => {
    if (!esJefaSubdireccion || inicioListo) return;
    setInicioListo(true);
    setVista("inicio");
  }, [esJefaSubdireccion, inicioListo]);
  // Informática y Varios entra a su cuadro (la planilla del departamento);
  // ya no tiene el panel anterior de expedientes.
  const esIyV = sesion?.departamentoSlug === "informatica-y-varios";
  const [cuadroListo, setCuadroListo] = useState(false);
  useEffect(() => {
    if (!esIyV || cuadroListo) return;
    setCuadroListo(true);
    setVista("cuadroIyV");
  }, [esIyV, cuadroListo]);
  function irA(v, solapa) {
    setSolapaPedida(solapa ? { vista: v, solapa, n: Date.now() } : null);
    setVista(v);
  }
  const solapaDe = v => (solapaPedida?.vista === v ? solapaPedida : null);
  // Un aviso de la campana pide abrir un expediente de Resoluciones: se va
  // a su panel (solapa General, donde están todos) con la ficha abierta.
  useEffect(() => {
    function abrirResolucion(ev) {
      setSolapaPedida({ vista: "expedientes", solapa: "general", abrir: ev.detail?.id, n: Date.now() });
      setVista("expedientes");
    }
    window.addEventListener(EVENTO_ABRIR_RESOLUCION, abrirResolucion);
    return () => window.removeEventListener(EVENTO_ABRIR_RESOLUCION, abrirResolucion);
  }, []);
  const [moduloValor, setModuloValor] = useState(200000);
  const [expedientes, setExpedientes] = useState([]);
  const [secciones, setSecciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [areaFiltro, setAreaFiltro] = useState("Todas");
  const [tipoFiltro, setTipoFiltro] = useState("Todos");
  const [estadoFiltro, setEstadoFiltro] = useState("Todos");
  const [organismoFiltro, setOrganismoFiltro] = useState("Todos");
  const [vencimientoFiltro, setVencimientoFiltro] = useState("Todos");
  const [nombreCortoFiltro, setNombreCortoFiltro] = useState("");
  const [zonaFiltro, setZonaFiltro] = useState("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [visibles, setVisibles] = useState(6);
  const [vistaListado, setVistaListado] = useState("tarjetas"); // 'tarjetas' | 'tabla' (Servicios)
  // Edición rápida de Sector/Estado de convocatoria desde la tabla (sin
  // entrar a la ficha) — guarda el expediente sobre el que se abrió el modal.
  const [cambiarSectorExp, setCambiarSectorExp] = useState(null);
  // Expedientes de la tarjeta a borrar con el tacho (solo Soporte).
  const [eliminarTarjeta, setEliminarTarjeta] = useState(null);
  const [cambiarEstadoExp, setCambiarEstadoExp] = useState(null);
  const [estadoComoPasoDos, setEstadoComoPasoDos] = useState(false);
  const [seleccionado, setSeleccionado] = useState(null);
  const [formAbierto, setFormAbierto] = useState(null); // 'nuevo' | 'editar' | 'renovacion'
  // Orígenes elegidos en una tarjeta de Servicios para "Unificar renovación"
  // (no depende de `seleccionado`/`formAbierto` porque son varios expedientes
  // de distintas cadenas, no uno solo).
  const [unificarOrigenes, setUnificarOrigenes] = useState(null);
  // Cargas de Mesa de Entradas para este departamento, pendientes de
  // confirmar; `confirmandoMesa` es la que se está caratulando.
  const [pendientesMesa, setPendientesMesa] = useState([]);
  const [pendientesMesaAbierto, setPendientesMesaAbierto] = useState(false);
  const [confirmandoMesa, setConfirmandoMesa] = useState(null);
  const [toast, setToast] = useState("");

  function mostrarToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  // Las secciones son estado local (no rutas), así que el navegador no
  // resetea el scroll al cambiar: se hace a mano al pasar de sección o de
  // un expediente a otro.
  const idSeleccionado = seleccionado?.id;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vista, idSeleccionado]);

  // Carga inicial desde la base real una vez que hay sesión.
  useEffect(() => {
    if (status !== "authenticated") return;
    let activo = true;
    (async () => {
      setCargando(true);
      try {
        const [resExp, resVM, resTel, resMesa] = await Promise.all([
          fetch("/api/expedientes"),
          fetch("/api/valor-modular"),
          fetch("/api/telefonos"),
          fetch("/api/mesa-entradas/pendientes"),
        ]);
        if (resMesa.ok) {
          const dataMesa = await resMesa.json();
          if (activo) setPendientesMesa(dataMesa.pendientes || []);
        }
        const data = await resExp.json();
        if (activo) setExpedientes((data.expedientes || []).map(normalizarExpediente));
        if (resVM.ok) {
          const dataVM = await resVM.json();
          if (activo && dataVM.valorModular?.valor) setModuloValor(dataVM.valorModular.valor);
        }
        if (resTel.ok) {
          const dataTel = await resTel.json();
          if (activo && dataTel.secciones?.length) setSecciones(dataTel.secciones);
        }
      } catch {
        if (activo) mostrarToast("No se pudieron cargar los expedientes");
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => { activo = false; };
  }, [status]);

  // Vuelve a pedir el listado completo tras una mutación. Si se pasa un id,
  // re-sincroniza el expediente abierto en el detalle con la copia fresca.
  async function refrescar(idSeleccion) {
    const res = await fetch("/api/expedientes");
    const data = await res.json();
    const lista = (data.expedientes || []).map(normalizarExpediente);
    setExpedientes(lista);
    if (idSeleccion != null) {
      setSeleccionado(lista.find((e) => e.id === idSeleccion) || null);
    }
    return lista;
  }

  const filtrados = useMemo(() => {
    return expedientes.filter((e) => {
      if (areaFiltro !== "Todas" && e.area !== areaFiltro) return false;
      if (tipoFiltro !== "Todos" && e.tipo !== tipoFiltro) return false;
      if (estadoFiltro !== "Todos" && e.estadoGeneral !== estadoFiltro) return false;
      if (organismoFiltro !== "Todos" && !(e.organismos || []).includes(organismoFiltro)) return false;
      if (zonaFiltro !== "Todas" && e.zona !== zonaFiltro) return false;
      if (nombreCortoFiltro.trim() && !(e.nombreCorto || "").toLowerCase().includes(nombreCortoFiltro.trim().toLowerCase())) return false;
      if (vencimientoFiltro !== "Todos") {
        const dias = diasRestantes(e.fechaVencimiento);
        const niv = alerta(dias);
        if (vencimientoFiltro === "proximos" && !(dias >= 0 && dias < 90)) return false;
        if (vencimientoFiltro === "criticos" && niv !== "rojo") return false;
        if (vencimientoFiltro === "vencidos" && niv !== "vencido") return false;
        if (vencimientoFiltro === "enPlazo" && niv !== "verde") return false;
      }
      if (busqueda) {
        const q = busqueda.toLowerCase();
        const campos = [e.exp, e.nombreCorto, e.objeto, e.adjudicatario, ...(e.organismos || [])];
        if (!campos.some(c => String(c || "").toLowerCase().includes(q))) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.fechaVencimiento) - new Date(a.fechaVencimiento));
  }, [expedientes, areaFiltro, tipoFiltro, estadoFiltro, organismoFiltro, zonaFiltro, vencimientoFiltro, nombreCortoFiltro, busqueda]);

  // La tabla tiene sus propios filtros por columna y no muestra la barra de
  // filtros general: solo respeta la búsqueda de arriba, para que un filtro
  // de la barra que quedó puesto no esconda filas sin que se vea.
  const filtradosTabla = useMemo(() => {
    if (!busqueda) return expedientes;
    const q = busqueda.toLowerCase();
    return expedientes.filter(e => [e.exp, e.nombreCorto, e.objeto, e.adjudicatario, ...(e.organismos || [])]
      .some(c => String(c || "").toLowerCase().includes(q)));
  }, [expedientes, busqueda]);

  // En Servicios, varios expedientes con el mismo tipo de servicio, fuero
  // (cámara) y zona son la misma prestación repetida con distinto N° de
  // expediente — se agrupan en una sola card en vez de repetir tarjetas casi
  // idénticas, aunque sean de organismos distintos (la card los lista
  // todos). Fueros distintos nunca comparten card.
  const itemsListado = useMemo(() => {
    if (sesion?.departamentoSlug !== "servicios") {
      return filtrados.map(e => ({ tipo: "individual", exp: e }));
    }
    const grupos = new Map();
    const orden = [];
    for (const e of filtrados) {
      const clave = e.tipo + "||" + (e.zona || "") + "||" + [...(e.fuero || [])].sort().join(",");
      if (!grupos.has(clave)) { grupos.set(clave, []); orden.push(clave); }
      grupos.get(clave).push(e);
    }
    // La card no muestra antecedentes (ver TarjetaGrupoServicios), así que un
    // grupo que solo tiene antecedentes quedaría como card vacía ("0
    // expedientes") — esos se omiten; siguen visibles en la vista de tabla.
    return orden.filter(clave => grupos.get(clave).some(e => e.rol !== "antecedente")).map(clave => {
      const items = grupos.get(clave);
      // Aunque sea un único expediente, en Servicios se muestra con la misma
      // card "de grupo" (organismo, direcciones, sector/convocatoria,
      // prórroga, días frenado) en vez de la card genérica simplificada.
      const organismos = Array.from(new Set(items.flatMap(i => i.organismos || [])));
      return { tipo: "grupo", clave, grupo: { tipo: items[0].tipo, zona: items[0].zona, fuero: items[0].fuero || [], organismos, items } };
    });
  }, [filtrados, sesion?.departamentoSlug]);

  const resumen = useMemo(() => {
    const anioActual = HOY.getFullYear();
    const activos = expedientes.filter(e => e.estadoGeneral !== "Archivado" && e.estadoGeneral !== "Finalizado");
    const vigentes = activos.filter(e => e.estadoGeneral === "Vigente").length;
    const proximosVencer = activos.filter(e => { const d = diasRestantes(e.fechaVencimiento); return d >= 0 && d < 90; }).length;
    const enRenovacion = activos.filter(e => e.estadoGeneral === "En trámite de renovación").length;
    const montoComprometidoAnioActual = activos
      .filter(e => e.fechaInicio && new Date(e.fechaInicio + "T00:00:00").getFullYear() === anioActual)
      .reduce((s, e) => s + (e.montoARS || 0), 0);
    const porArea = {
      Informatica: activos.filter(e => e.area === "Informatica").length,
      Varios: activos.filter(e => e.area === "Varios").length,
    };

    // Desglose de presupuesto comprometido por ejercicio financiero (año de inicio) y área,
    // considerando TODOS los expedientes (incluye archivados/finalizados) para fines de informe histórico.
    const porEjercicio = {};
    expedientes.forEach(e => {
      const ejercicio = e.fechaInicio ? new Date(e.fechaInicio + "T00:00:00").getFullYear() : "Sin fecha";
      if (!porEjercicio[ejercicio]) {
        porEjercicio[ejercicio] = { ejercicio, Informatica: 0, Varios: 0, total: 0, cantidad: 0 };
      }
      porEjercicio[ejercicio][e.area] = (porEjercicio[ejercicio][e.area] || 0) + (e.montoARS || 0);
      porEjercicio[ejercicio].total += (e.montoARS || 0);
      porEjercicio[ejercicio].cantidad += 1;
    });
    const desgloseEjercicios = Object.values(porEjercicio).sort((a, b) => String(b.ejercicio).localeCompare(String(a.ejercicio)));
    const totalGeneralTodosLosEjercicios = desgloseEjercicios.reduce((s, f) => s + f.total, 0);

    return {
      vigentes, proximosVencer, enRenovacion, porArea, desgloseEjercicios,
      anioActual, montoComprometidoAnioActual, totalGeneralTodosLosEjercicios,
    };
  }, [expedientes]);


  async function guardarValorModular(nuevoValor) {
    const anterior = moduloValor;
    setModuloValor(nuevoValor); // optimista
    try {
      const res = await fetch("/api/valor-modular", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valor: nuevoValor }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setModuloValor(data.valorModular?.valor ?? nuevoValor);
      mostrarToast("Valor modular actualizado");
    } catch {
      setModuloValor(anterior); // revierte si falló
      mostrarToast("No se pudo guardar el valor modular");
    }
  }

  function verExpediente(id) {
    const exp = expedientes.find(e => e.id === id);
    setSeleccionado(exp);
    setVista("expedienteDetalle");
  }

  async function guardarObservacion(id, entrada) {
    // entrada: { tipo: "general" | "movimiento", texto, sectorNuevo?, fechaPublicacion?, fechaApertura?, presupuestoOficial?, resolucionLlamado?, nroContratacion?, tieneProrroga?, encuadre? }
    const esMovimiento = entrada.tipo === "movimiento";
    const actual = expedientes.find((e) => e.id === id);
    const res = await fetch(`/api/expedientes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nuevaObservacion: entrada.texto,
        tipo: entrada.tipo,
        sectorAnterior: esMovimiento ? (actual?.sector ?? null) : null,
        sectorNuevo: esMovimiento ? entrada.sectorNuevo : null,
        ...(entrada.fechaPublicacion ? { fechaPublicacion: entrada.fechaPublicacion } : {}),
        ...(entrada.fechaApertura ? { fechaApertura: entrada.fechaApertura } : {}),
        ...(entrada.presupuestoOficial ? { presupuestoOficial: entrada.presupuestoOficial } : {}),
        ...(entrada.resolucionLlamado ? { resolucionLlamado: entrada.resolucionLlamado } : {}),
        ...(entrada.nroContratacion ? { nroContratacion: entrada.nroContratacion } : {}),
        ...(typeof entrada.tieneProrroga === "boolean" ? { tieneProrroga: entrada.tieneProrroga, mesesProrroga: entrada.mesesProrroga ?? null } : {}),
        ...(entrada.encuadre ? { encuadre: entrada.encuadre } : {}),
        ...(entrada.observacionGeneral ? { observacionGeneral: entrada.observacionGeneral } : {}),
      }),
    });
    if (!res.ok) { mostrarToast("No se pudo guardar la observación"); return false; }
    await refrescar(id);
    mostrarToast(esMovimiento ? "Movimiento cargado, sector actualizado" : "Observación agregada");
    return true;
  }

  // Edición rápida de estado de convocatoria (ej. desde la tabla), sin pasar
  // por "Editar expediente" ni tocar el resto de los campos.
  async function cambiarEstadoConvocatoria(exp, nuevo, observacionGeneral) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cambiarEstadoConvocatoria: nuevo, ...(observacionGeneral ? { observacionGeneral } : {}) }),
    });
    if (!res.ok) { mostrarToast("No se pudo actualizar el estado de convocatoria"); return; }
    await refrescar(exp.id);
    mostrarToast("Estado de convocatoria actualizado");
  }

  async function editarObservacion(expId, obsId, cambios) {
    // cambios: { texto, sectorNuevo? }  — solo jefe de departamento
    const res = await fetch(`/api/expedientes/${expId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editarObservacion: { obsId, ...cambios } }),
    });
    if (!res.ok) { mostrarToast("No se pudo editar la observación"); return; }
    await refrescar(expId);
    mostrarToast("Observación actualizada");
  }

  async function eliminarObservacion(expId, obsId) {
    const res = await fetch(`/api/expedientes/${expId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eliminarObservacion: { obsId } }),
    });
    if (!res.ok) { mostrarToast("No se pudo eliminar la observación"); return; }
    await refrescar(expId);
    mostrarToast("Observación eliminada");
  }

  async function eliminarExpediente(id) {
    const res = await fetch(`/api/expedientes/${id}`, { method: "DELETE" });
    if (!res.ok) { mostrarToast("No se pudo eliminar el expediente"); return; }
    setSeleccionado(null);
    setVista("expedientes");
    await refrescar();
    mostrarToast("Expediente eliminado");
  }

  // Tacho de las tarjetas (Soporte): borra todos los expedientes que contiene.
  async function eliminarExpedientesDeTarjeta(ids) {
    let fallidos = 0;
    for (const id of ids) {
      const res = await fetch(`/api/expedientes/${id}`, { method: "DELETE" });
      if (!res.ok) fallidos++;
    }
    setEliminarTarjeta(null);
    await refrescar();
    mostrarToast(fallidos > 0 ? `No se pudieron eliminar ${fallidos} de ${ids.length} expedientes` : "Tarjeta eliminada");
  }

  async function toggleDocumentacion(id, indice) {
    const exp = expedientes.find((e) => e.id === id);
    if (!exp) return;
    const docs = documentacionDeExpediente(exp);
    const target = docs[indice];
    if (!target) return;
    const res = await fetch(`/api/expedientes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toggleDoc: { indice, cargado: !target.cargado, items: docs.map((d) => d.item) },
      }),
    });
    if (!res.ok) { mostrarToast("No se pudo actualizar la documentación"); return; }
    await refrescar(seleccionado && seleccionado.id === id ? id : undefined);
  }

  // Vincula el resultado de un cotizador (taquigráfico, policía adicional, avisos)
  // al expediente correspondiente, agregándolo como observación con el monto aprobado.
  function vincularCotizacionAExpediente(expNumero, texto) {
    const match = expedientes.find(e => mismoExp(e.exp, expNumero));
    if (!match) {
      mostrarToast("No se encontró el expediente " + expNumero + " para vincular");
      return false;
    }
    fetch(`/api/expedientes/${match.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nuevaObservacion: texto, tipo: "general" }),
    })
      .then((res) => {
        if (!res.ok) { mostrarToast("No se pudo vincular al expediente " + match.exp); return; }
        return refrescar(seleccionado && seleccionado.id === match.id ? match.id : undefined)
          .then(() => mostrarToast("Vinculado al expediente " + match.exp));
      })
      .catch(() => mostrarToast("No se pudo vincular al expediente " + match.exp));
    return true;
  }

  // "Aprobar y vincular" del cotizador de policía adicional: marca el expediente
  // como policía adicional, guarda el snapshot de la cotización y tilda el paso
  // del cotizador en el circuito de legalidad.
  async function vincularCotizacionPolicia(datos) {
    const match = expedientes.find(e => mismoExp(e.exp, datos.expNro));
    if (!match) {
      mostrarToast("No se encontró el expediente " + datos.expNro + " para vincular");
      return false;
    }
    const res = await fetch(`/api/expedientes/${match.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vincularCotizacionPolicia: {
          fuerza: datos.fuerza,
          periodicidad: datos.periodicidad,
          periodo: datos.periodo,
          dias: datos.dias,
          modulosPorDia: datos.modulosPorDia,
          cantidadOficiales: datos.cantidadOficiales,
          modalidades: datos.modalidades,
          totalModulos: datos.totalModulos,
          costoTotal: datos.costoTotal,
          objeto: datos.objeto,
          desglose: datos.desglose,
          texto: datos.texto,
          aprobadoEn: new Date().toISOString().slice(0, 10),
        },
      }),
    });
    if (!res.ok) { mostrarToast("No se pudo vincular la cotización al expediente " + match.exp); return false; }
    await refrescar(seleccionado && seleccionado.id === match.id ? match.id : undefined);
    mostrarToast("Cotización aprobada y vinculada a " + match.exp);
    return true;
  }

  async function crearRenovacion(vigente, datos) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ renovarDeId: vigente.id, ...datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo crear la renovación");
      return;
    }
    const data = await res.json();
    await refrescar(data.expediente?.id);
    setFormAbierto(null);
    mostrarToast("Renovación creada y vinculada a " + vigente.exp);
  }

  // Une la cobertura activa de dos o más cadenas (trámites) que vencen el
  // mismo período en una sola renovación nueva, con su propia tarjeta.
  async function unificarRenovacion(origenes, datos) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unificarDeIds: origenes.map((o) => o.id), ...datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo unificar la renovación");
      return;
    }
    const data = await res.json();
    await refrescar(data.expediente?.id);
    setUnificarOrigenes(null);
    mostrarToast("Renovación unificada creada" + (data.expediente?.exp ? " — " + data.expediente.exp : ""));
  }

  // El contrato anterior vence y la renovación pasa a ser el nuevo Vigente.
  async function activarRenovacion(renovacion) {
    const vigenteAnterior = expedientes.find(e => e.cadenaId === renovacion.cadenaId && e.rol === "vigente");
    const res = await fetch(`/api/expedientes/${renovacion.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activarRenovacion: true }),
    });
    if (!res.ok) { mostrarToast("No se pudo activar la renovación"); return; }
    await refrescar(renovacion.id);
    mostrarToast(
      vigenteAnterior
        ? "Activado como Vigente. " + vigenteAnterior.exp + " pasó a ser el Antecedente."
        : "Activado como Vigente."
    );
  }

  async function activarProrroga(exp, datos) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activarProrroga: datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo activar la prórroga");
      return;
    }
    await refrescar(exp.id);
    setFormAbierto(null);
    mostrarToast("Prórroga activada, vencimiento extendido");
  }

  async function crearParche(origen, datos) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parcheDeId: origen.id, ...datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo generar el parche");
      return;
    }
    const data = await res.json();
    await refrescar(data.expediente?.id);
    setFormAbierto(null);
    mostrarToast("Parche generado y vinculado a " + origen.exp);
  }

  async function crearProrrogaDepartamento(origen, datos) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prorrogaDepartamentoDeId: origen.id, ...datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo habilitar la prórroga");
      return;
    }
    const data = await res.json();
    await refrescar(data.expediente?.id);
    setFormAbierto(null);
    mostrarToast("Prórroga (departamento) generada y vinculada a " + origen.exp);
  }

  async function relanzarConvocatoria(exp, datos) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ relanzarConvocatoria: datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo relanzar la convocatoria");
      return;
    }
    await refrescar(exp.id);
    setFormAbierto(null);
    mostrarToast("Convocatoria relanzada");
  }

  async function resolverApertura(exp, huboOfertas) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolverApertura: { huboOfertas } }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo guardar la respuesta");
      return;
    }
    await refrescar();
    mostrarToast(huboOfertas ? "Registrado: se presentaron ofertas" : "Registrado: convocatoria desierta");
  }

  async function cambiarFechaCorteLegitimoAbono(exp, fechaVencimiento) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fechaVencimiento, tipoParche: "Legítimo abono" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo cambiar la fecha de corte");
      return;
    }
    await refrescar(exp.id);
    setFormAbierto(null);
    mostrarToast("Fecha de corte actualizada");
  }

  async function generarContratacionFracasada(exp, datos) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ generarContratacionFracasada: datos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo generar la contratación");
      return;
    }
    await refrescar(exp.id);
    setFormAbierto(null);
    mostrarToast("Contratación generada bajo el mismo N° de expediente");
  }

  async function generarContratacionesFracasada(origen, grupos) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ generarContratacionesFracasadaDeId: origen.id, grupos }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudieron generar las contrataciones");
      return;
    }
    const data = await res.json();
    await refrescar(data.expedientes?.[0]?.id);
    setFormAbierto(null);
    mostrarToast((data.expedientes?.length || 0) + " contratación(es) generada(s) — " + origen.exp + " queda como antecedente fracasado");
  }

  async function resolverAdjudicacionTotal(origen, estadoConvocatoria, datos) {
    const res = await fetch(`/api/expedientes/${origen.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        estadoConvocatoria,
        ...(datos?.adjudicatario ? { adjudicatario: datos.adjudicatario } : {}),
        ...(datos?.adjudicacionPorRenglon ? { adjudicacionPorRenglon: datos.adjudicacionPorRenglon } : {}),
        ...(datos?.montoARS != null ? { montoARS: datos.montoARS } : {}),
        ...(datos?.montoUSD != null ? { montoUSD: datos.montoUSD } : {}),
        ...(datos?.resolucionAdjudicacion ? { resolucionAdjudicacion: datos.resolucionAdjudicacion } : {}),
        ...(datos?.resolucionLlamado ? { resolucionLlamado: datos.resolucionLlamado } : {}),
        ...(datos?.ocResolucion ? { ocResolucion: datos.ocResolucion } : {}),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo actualizar el estado de convocatoria");
      return;
    }
    await refrescar(origen.id);
    setFormAbierto(null);
    mostrarToast("Estado de convocatoria: " + estadoConvocatoria);
  }

  async function dividirExpediente(origen, grupos, adjudicacionPorRenglon, resolucionAdjudicacion, ocResolucion, montoUSD, resolucionLlamado) {
    const res = await fetch("/api/expedientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ divisionDeId: origen.id, grupos, adjudicacionPorRenglon, resolucionAdjudicacion, ocResolucion, montoUSD, resolucionLlamado }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo dividir el expediente");
      return;
    }
    const data = await res.json();
    await refrescar(data.expedientes?.[0]?.id);
    setFormAbierto(null);
    mostrarToast(
      (data.expedientes?.length || 0) + " expediente(s) nuevo(s) — el resto queda vinculado a " + origen.exp
    );
  }

  async function reunificar(exp, unificado) {
    const res = await fetch(`/api/expedientes/${exp.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reunificar: unificado }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      mostrarToast(data.error || "No se pudo actualizar la unificación");
      return;
    }
    await refrescar(exp.id);
    mostrarToast(unificado ? "Expedientes reunificados" : "Expedientes separados de nuevo");
  }

  if (status === "loading") {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Cargando...</div>;
  }
  if (!sesion) {
    return <Login />;
  }
  if (cargando) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Cargando...</div>;
  }

  const puedeEditar = sesion.rol === "admin" || sesion.rol === "operador";
  const esJefe = sesion.rol === "admin"; // jefe de departamento
  const puedeEliminar = esJefe;
  const puedeEliminarTarjetas = sesion.rol === "soporte";
  const esInformaticaYVarios = sesion.departamentoSlug === "informatica-y-varios";
  // Mesa de Entradas solo registra entradas/salidas: tiene su propio
  // listado (MesaDeEntradas) y no usa las vistas de expedientes del resto.
  const esMesaDeEntradas = sesion.departamentoSlug === "mesa-de-entradas";
  // El panel de control de Servicios es lo único que ve su usuario (ver
  // EMAIL_CONTROL_SERVICIOS).
  const esControlServicios = sesion.email === EMAIL_CONTROL_SERVICIOS;
  // Resoluciones es un sistema aparte: su planilla, Valor Modular,
  // Teléfonos y el cuadro cronológico (solo lectura salvo la planilla).
  // Licitaciones es otro sistema aparte, con las mismas secciones.
  const esLicitaciones = sesion.departamentoSlug === SLUG_LICITACIONES;
  const esOrdenesCompra = sesion.departamentoSlug === SLUG_ORDENES_COMPRA;
  const esResoluciones = sesion.departamentoSlug === SLUG_RESOLUCIONES;
  // Gráficos, el Plan de Obras y el panel de Licitaciones (además del
  // suyo) son solo de la jefa de la Subdirección; el informe del día, de
  // Resoluciones (la jefa incluida).
  const vistaResoluciones = VISTAS_RESOLUCIONES.includes(vista) || (vista === "informeDia" && esResoluciones)
    || (["inicio", "graficosResoluciones", "planObras", "licitaciones", "ordenesCompra"].includes(vista) && sesion.email === EMAIL_JEFA_SUBDIRECCION)
    ? vista
    : "expedientes";
  // Defensivo: si se llega a una vista exclusiva de Informática y Varios sin pasar
  // por el botón del navbar (ej. estado previo de sesión), se vuelve al listado.
  // Informática y Varios no tiene el panel anterior de expedientes (ni sus
  // fichas): cualquier camino que lleve ahí abre su cuadro.
  const vistaEfectiva = (!esInformaticaYVarios && VISTAS_EXCLUSIVAS_INFORMATICA_Y_VARIOS.includes(vista))
    || (esMesaDeEntradas && VISTAS_EXCLUIDAS_MESA_DE_ENTRADAS.includes(vista))
    ? "expedientes"
    : esInformaticaYVarios && ["expedientes", "expedienteDetalle"].includes(vista) ? "cuadroIyV"
    : vista;
  const enTabla = vistaListado === "tabla" && !esInformaticaYVarios;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-md shadow-lg flex items-center gap-2">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      <TopBar sesion={sesion} onLogout={() => signOut()} busqueda={busqueda} setBusqueda={setBusqueda} vista={vista} setVista={v => irA(v)} mostrarToast={mostrarToast} />

      <main className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {esResoluciones || esLicitaciones || esOrdenesCompra ? (
          vistaResoluciones === "inicio" ? (
            <InicioSubdireccion onIr={irA} mostrarToast={mostrarToast} />
          ) : vistaResoluciones === "valorModular" ? (
            <ValorModular moduloValor={moduloValor} setModuloValor={guardarValorModular} sesion={sesion} />
          ) : vistaResoluciones === "mapaJudicial" ? (
            <MapaJudicial />
          ) : vistaResoluciones === "listadoTelefonos" ? (
            <ListadoTelefonos sesion={sesion} mostrarToast={mostrarToast} seccionesIniciales={secciones} onGuardado={setSecciones} />
          ) : vistaResoluciones === "graficosResoluciones" ? (
            <GraficosSubdireccion mostrarToast={mostrarToast} />
          ) : vistaResoluciones === "planObras" ? (
            <PlanObras mostrarToast={mostrarToast} />
          ) : vistaResoluciones === "informeDia" ? (
            <InformeDia />
          ) : vistaResoluciones === "cuadroCronologico" ? (
            <CuadroCronologico />
          ) : vistaResoluciones === "ordenesCompra" || esOrdenesCompra ? (
            <PanelOrdenesCompra key={solapaDe("ordenesCompra")?.n} solapaInicial={solapaDe("ordenesCompra")?.solapa} sesion={sesion} mostrarToast={mostrarToast} />
          ) : vistaResoluciones === "licitaciones" || esLicitaciones ? (
            <PanelLicitaciones key={solapaDe("licitaciones")?.n} solapaInicial={solapaDe("licitaciones")?.solapa} sesion={sesion} mostrarToast={mostrarToast} />
          ) : (
            <PanelResoluciones key={solapaDe("expedientes")?.n} solapaInicial={solapaDe("expedientes")?.solapa} abrirId={solapaDe("expedientes")?.abrir}
              sesion={sesion} mostrarToast={mostrarToast} />
          )
        ) : esControlServicios ? (
          <PanelControlServicios mostrarToast={mostrarToast} />
        ) : vistaEfectiva === "cuadroIyV" ? (
          <PanelCuadroIyV sesion={sesion} mostrarToast={mostrarToast} />
        ) : vistaEfectiva === "valorModular" ? (
          <ValorModular
            moduloValor={moduloValor}
            setModuloValor={guardarValorModular}
            sesion={sesion}
          />
        ) : vistaEfectiva === "mapaJudicial" ? (
          <MapaJudicial />
        ) : vistaEfectiva === "custodiasPolicia" ? (
          <PanelCustodias sesion={sesion} mostrarToast={mostrarToast} />
        ) : vistaEfectiva === "cotizadorTaquigrafico" ? (
          <CotizadorTaquigrafico sesion={sesion} mostrarToast={mostrarToast} expedientes={expedientes} onVincular={vincularCotizacionAExpediente} />
        ) : vistaEfectiva === "cotizadorPolicia" ? (
          <CotizadorPolicia mostrarToast={mostrarToast} expedientes={expedientes} onAprobarYVincular={vincularCotizacionPolicia} />
        ) : vistaEfectiva === "informePoliciaAdicional" ? (
          <InformePoliciaAdicional expedientes={expedientes} moduloValor={moduloValor} />
        ) : vistaEfectiva === "informeOrganismos" ? (
          <InformeOrganismos expedientes={expedientes} />
        ) : vistaEfectiva === "informeServicios" ? (
          <InformeServicios expedientes={expedientes} />
        ) : vistaEfectiva === "aperturas" ? (
          <Aperturas expedientes={expedientes} onVerExpediente={verExpediente} onResolverApertura={resolverApertura} />
        ) : vistaEfectiva === "cotizadorAvisos" ? (
          <CotizadorAvisos mostrarToast={mostrarToast} expedientes={expedientes} onVincular={vincularCotizacionAExpediente} />
        ) : vistaEfectiva === "listadoTelefonos" ? (
          <ListadoTelefonos sesion={sesion} mostrarToast={mostrarToast} seccionesIniciales={secciones} onGuardado={setSecciones} />
        ) : vistaEfectiva === "registroCambios" && sesion.rol === "soporte" ? (
          <RegistroCambios />
        ) : vistaEfectiva === "agentesResoluciones" && sesion.rol === "soporte" ? (
          <AgentesResoluciones mostrarToast={mostrarToast} />
        ) : vistaEfectiva === "planillaCotizacion" ? (
          <PlanillaCotizacion mostrarToast={mostrarToast} />
        ) : esMesaDeEntradas ? (
          <MesaDeEntradas sesion={sesion} busqueda={busqueda} mostrarToast={mostrarToast} />
        ) : vistaEfectiva === "expedienteDetalle" && seleccionado ? (
          <PaginaExpediente
            exp={seleccionado}
            expedientes={expedientes}
            onVolver={() => { setVista("expedientes"); setSeleccionado(null); }}
            onNavegar={(id) => verExpediente(id)}
            onObservacion={guardarObservacion}
            onEditarObservacion={editarObservacion}
            onEliminarObservacion={eliminarObservacion}
            onDocumentacion={toggleDocumentacion}
            onEliminar={eliminarExpediente}
            onEditar={() => setFormAbierto("editar")}
            onRenovar={() => setFormAbierto("renovacion")}
            onActivar={() => activarRenovacion(seleccionado)}
            onGestionarProrroga={() => setFormAbierto("prorroga")}
            onGenerarParche={() => setFormAbierto("generarParche")}
            onDividir={() => setFormAbierto("dividir")}
            onRelanzarConvocatoria={() => setFormAbierto("relanzarConvocatoria")}
            onCambiarFechaCorteLegitimoAbono={() => setFormAbierto("cambiarFechaCorteLegitimoAbono")}
            onGenerarContratacionFracasada={() => setFormAbierto("generarContratacionFracasada")}
            onReunificar={(unificado) => reunificar(seleccionado, unificado)}
            puedeEditar={puedeEditar}
            puedeEliminar={puedeEliminar}
            esJefe={esJefe}
            moduloValor={moduloValor}
          />
        ) : (
          <>
            <Resumen resumen={resumen} mostrarDesgloseArea={esInformaticaYVarios} />

            {!enTabla && (
              <FiltroBar
                areaFiltro={areaFiltro} setAreaFiltro={setAreaFiltro}
                tipoFiltro={tipoFiltro} setTipoFiltro={setTipoFiltro}
                estadoFiltro={estadoFiltro} setEstadoFiltro={setEstadoFiltro}
                organismoFiltro={organismoFiltro} setOrganismoFiltro={setOrganismoFiltro}
                vencimientoFiltro={vencimientoFiltro} setVencimientoFiltro={setVencimientoFiltro}
                nombreCortoFiltro={nombreCortoFiltro} setNombreCortoFiltro={setNombreCortoFiltro}
                zonaFiltro={zonaFiltro} setZonaFiltro={setZonaFiltro}
                total={filtrados.length}
                puedeEditar={puedeEditar}
                onNuevo={() => setFormAbierto("nuevo")}
                onCaratular={() => setFormAbierto("caratular")}
                departamentoSlug={sesion.departamentoSlug}
              />
            )}

            {/* En Servicios se puede alternar entre tarjetas y tabla. Al lado,
                si hay, lo que cargó Mesa de Entradas para confirmar (también
                en Informática y Varios). */}
            {(!esInformaticaYVarios || pendientesMesa.length > 0) && (
              <div className="flex items-center gap-1.5">
                {!esInformaticaYVarios && (
                <>
                <button
                  type="button"
                  onClick={() => setVistaListado("tarjetas")}
                  className={"flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border transition-colors " +
                    (vistaListado === "tarjetas" ? "bg-slate-900 text-white border-slate-900" : "border-slate-300 text-slate-600 hover:border-slate-500")}
                >
                  <LayoutGrid size={13} /> Tarjetas
                </button>
                <button
                  type="button"
                  onClick={() => setVistaListado("tabla")}
                  className={"flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border transition-colors " +
                    (vistaListado === "tabla" ? "bg-slate-900 text-white border-slate-900" : "border-slate-300 text-slate-600 hover:border-slate-500")}
                >
                  <Table2 size={13} /> Tabla
                </button>
                </>
                )}
                {pendientesMesa.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPendientesMesaAbierto(true)}
                    className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  >
                    <Inbox size={13} /> Cargados por Mesa de Entradas ({pendientesMesa.length})
                  </button>
                )}
              </div>
            )}

            {enTabla ? (
              <TablaExpedientesServicios
                expedientes={filtradosTabla}
                onVer={verExpediente}
                puedeEditar={puedeEditar}
                onCambiarSector={(exp) => setCambiarSectorExp(exp)}
                onCambiarEstadoConvocatoria={(exp) => setCambiarEstadoExp(exp)}
                onNuevo={() => setFormAbierto("nuevo")}
                onCaratular={() => setFormAbierto("caratular")}
              />
            ) : (
              <>
                <Masonry>
                  {itemsListado.slice(0, visibles).map(item => {
                    const clave = item.tipo === "grupo" ? item.clave : item.exp.id;
                    const tarjeta = item.tipo === "grupo"
                      ? <TarjetaGrupoServicios key={clave} grupo={item.grupo} todos={expedientes} onVer={verExpediente} onUnificar={(origenes) => setUnificarOrigenes(origenes)} puedeEditar={puedeEditar} />
                      : <TarjetaExpediente key={clave} exp={item.exp} onVer={() => verExpediente(item.exp.id)} />;
                    if (!puedeEliminarTarjetas) return tarjeta;
                    return (
                      <div key={clave} className="relative flex flex-col">
                        {tarjeta}
                        <button
                          type="button"
                          title="Eliminar tarjeta"
                          onClick={() => setEliminarTarjeta(item.tipo === "grupo" ? item.grupo.items : [item.exp])}
                          className="absolute -top-2 -right-2 p-1.5 rounded-full bg-white border border-red-200 text-red-600 shadow-sm hover:bg-red-50 hover:border-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </Masonry>

                {itemsListado.length === 0 && (
                  <div className="text-center py-16 text-slate-500 text-sm">
                    No se encontraron expedientes con los filtros aplicados.
                  </div>
                )}

                {visibles < itemsListado.length && (
                  <div className="flex justify-center pt-2">
                    <button
                      onClick={() => setVisibles(v => v + 6)}
                      className="px-5 py-2.5 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-slate-500 transition-colors"
                    >
                      Ver más expedientes ({itemsListado.length - visibles} restantes)
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      {formAbierto === "nuevo" && (
        <FormularioExpediente
          titulo="Nuevo expediente"
          esNuevo
          expedientes={expedientes}
          departamentoSlug={sesion.departamentoSlug}
          onCerrar={() => setFormAbierto(null)}
          onGuardar={async (datos) => {
            const { antecedenteExp, ...resto } = datos;
            const { cadenaId, rolNuevo, idVigenteAActualizar, mensaje } = resolverCadena(antecedenteExp, expedientes);

            const res = await fetch("/api/expedientes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...resto,
                montoARS: Number(resto.montoARS) || 0,
                montoUSD: Number(resto.montoUSD) || 0,
                cadenaId,
                rol: rolNuevo,
                estadoGeneral: rolNuevo === "renovacion" ? "En trámite de renovación" : resto.estadoGeneral,
                idVigenteAActualizar,
              }),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              mostrarToast(data.error || "No se pudo crear el expediente");
              return;
            }
            await refrescar();
            setFormAbierto(null);
            mostrarToast(mensaje);
          }}
        />
      )}

      {pendientesMesaAbierto && (
        <ModalPendientesMesa
          pendientes={pendientesMesa}
          puedeConfirmar={puedeEditar}
          onCerrar={() => setPendientesMesaAbierto(false)}
          onConfirmar={(carga) => { setPendientesMesaAbierto(false); setConfirmandoMesa(carga); setFormAbierto("caratular"); }}
        />
      )}

      {formAbierto === "caratular" && (
        <CaratularExpediente
          key={confirmandoMesa?.id || "nuevo"}
          departamentoSlug={sesion.departamentoSlug}
          expedientes={expedientes}
          desdeMesa={confirmandoMesa}
          onCerrar={() => { setFormAbierto(null); setConfirmandoMesa(null); }}
          onGuardar={async (datos) => {
            const { antecedenteExp, ...resto } = datos;
            const resuelto = resolverCadena(antecedenteExp, expedientes);
            const { cadenaId, match } = resuelto;

            // El rol y el estado se deciden según el período cargado, no por
            // default: si ya terminó, es un antecedente cerrado; si todavía
            // no arrancó, es una renovación en trámite (avisa cuándo
            // arranca); si ya está corriendo hoy, es un Vigente (avisa
            // cuándo finaliza).
            const vencimiento = resto.fechaVencimiento ? new Date(resto.fechaVencimiento + "T00:00:00") : null;
            const inicio = resto.fechaInicio ? new Date(resto.fechaInicio + "T00:00:00") : null;

            let rolFinal, estadoGeneralFinal;
            if (resto.esParche && match) {
              // Parche de la cadena referenciada: el usuario lo eligió
              // explícitamente, no se deduce del período.
              rolFinal = "parche";
              estadoGeneralFinal = vencimiento && vencimiento < HOY ? "Finalizado" : "Vigente";
            } else if (vencimiento && vencimiento < HOY) {
              rolFinal = "antecedente";
              estadoGeneralFinal = "Finalizado";
            } else if (inicio && inicio > HOY) {
              rolFinal = "renovacion";
              estadoGeneralFinal = "En trámite de renovación";
            } else {
              rolFinal = "vigente";
              estadoGeneralFinal = "Vigente";
            }

            // idVigenteAActualizar fuerza campos vacíos (N° de contratación,
            // montos, adjudicatario) y hereda la zona del vigente referenciado
            // — solo tiene sentido cuando el resultado es una renovación
            // vinculada de verdad.
            const idVigenteAActualizarFinal = rolFinal === "renovacion" ? resuelto.idVigenteAActualizar : null;

            const mensaje = rolFinal === "parche"
              ? "Expediente caratulado como parche (" + resto.tipoParche + ") de la cadena de " + match.exp + "."
              : rolFinal === "antecedente"
              ? "Expediente caratulado como antecedente cerrado (el período cargado ya venció)."
              : rolFinal === "vigente"
                ? "Expediente caratulado como Vigente (vence " + fmtFecha(resto.fechaVencimiento) + ")."
                : idVigenteAActualizarFinal
                  ? resuelto.mensaje
                  : "Expediente caratulado, en trámite de renovación" +
                    (match ? " y vinculado a la cadena de " + match.exp : "") +
                    (inicio ? " (arranca " + fmtFecha(resto.fechaInicio) + ")" : "") + ".";

            const res = await fetch("/api/expedientes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...resto,
                cadenaId,
                rol: rolFinal,
                estadoGeneral: estadoGeneralFinal,
                idVigenteAActualizar: idVigenteAActualizarFinal,
                ...(rolFinal === "parche" ? { encuadre: ENCUADRE_POR_TIPO_PARCHE[resto.tipoParche] || null } : {}),
              }),
            });
            if (!res.ok) {
              const dataErr = await res.json().catch(() => ({}));
              mostrarToast(dataErr.error || "No se pudo caratular el expediente");
              return;
            }
            const data = await res.json();
            await refrescar(data.expediente?.id);
            if (resto.mesaEntradaId) {
              setPendientesMesa(prev => prev.filter(p => p.id !== resto.mesaEntradaId));
              setConfirmandoMesa(null);
            }
            setFormAbierto(null);
            setVista("expedienteDetalle");
            mostrarToast(mensaje);
          }}
        />
      )}

      {formAbierto === "editar" && seleccionado && (
        <FormularioExpediente
          titulo={"Editar " + seleccionado.exp}
          inicial={seleccionado}
          expedientes={expedientes}
          departamentoSlug={sesion.departamentoSlug}
          onCerrar={() => setFormAbierto(null)}
          onGuardar={async (datos) => {
            const res = await fetch(`/api/expedientes/${seleccionado.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(datos),
            });
            if (!res.ok) { mostrarToast("No se pudo actualizar el expediente"); return; }
            await refrescar(seleccionado.id);
            setFormAbierto(null);
            mostrarToast("Expediente actualizado");
          }}
        />
      )}

      {formAbierto === "renovacion" && seleccionado && (
        <ConfirmarRenovacion
          exp={seleccionado}
          expedientes={expedientes}
          onCerrar={() => setFormAbierto(null)}
          onConfirmar={(datos) => crearRenovacion(seleccionado, datos)}
        />
      )}

      {unificarOrigenes && (
        <ConfirmarUnificarRenovacion
          origenes={unificarOrigenes}
          expedientes={expedientes}
          onCerrar={() => setUnificarOrigenes(null)}
          onConfirmar={(datos) => unificarRenovacion(unificarOrigenes, datos)}
        />
      )}

      {eliminarTarjeta && (
        <ModalEliminarTarjeta
          expedientes={eliminarTarjeta}
          onCerrar={() => setEliminarTarjeta(null)}
          onConfirmar={eliminarExpedientesDeTarjeta}
        />
      )}

      {cambiarSectorExp && (
        <ModalCambiarSector
          exp={cambiarSectorExp}
          onCerrar={() => setCambiarSectorExp(null)}
          onConfirmar={async (datos) => {
            // Paso 2: registrado el pase, sigue con el estado de convocatoria.
            const exp = cambiarSectorExp;
            const ok = await guardarObservacion(exp.id, datos);
            setCambiarSectorExp(null);
            if (ok) { setEstadoComoPasoDos(true); setCambiarEstadoExp(exp); }
          }}
        />
      )}

      {cambiarEstadoExp && (
        <ModalCambiarEstadoConvocatoria
          exp={cambiarEstadoExp}
          pasoDos={estadoComoPasoDos}
          onCerrar={() => { setCambiarEstadoExp(null); setEstadoComoPasoDos(false); }}
          onConfirmar={async (nuevo, observacionGeneral) => { await cambiarEstadoConvocatoria(cambiarEstadoExp, nuevo, observacionGeneral); setCambiarEstadoExp(null); setEstadoComoPasoDos(false); }}
        />
      )}

      {formAbierto === "generarParche" && seleccionado && (
        <GenerarParche
          exp={seleccionado}
          onCerrar={() => setFormAbierto(null)}
          onConfirmar={(datos) => crearParche(seleccionado, datos)}
        />
      )}

      {formAbierto === "prorroga" && seleccionado && (
        <GestionarProrroga
          exp={seleccionado}
          todos={expedientes}
          onCerrar={() => setFormAbierto(null)}
          onActivarOrganismo={(datos) => activarProrroga(seleccionado, datos)}
          onHabilitarDepartamento={(datos) => crearProrrogaDepartamento(seleccionado, datos)}
        />
      )}

      {formAbierto === "dividir" && seleccionado && (
        <ResolverAdjudicacion
          exp={seleccionado}
          onCerrar={() => setFormAbierto(null)}
          onResolverTotal={(estadoConvocatoria, datos) => resolverAdjudicacionTotal(seleccionado, estadoConvocatoria, datos)}
          onDividir={(grupos, adjudicacionPorRenglon, resolucionAdjudicacion, ocResolucion, montoUSD, resolucionLlamado) => dividirExpediente(seleccionado, grupos, adjudicacionPorRenglon, resolucionAdjudicacion, ocResolucion, montoUSD, resolucionLlamado)}
        />
      )}

      {formAbierto === "relanzarConvocatoria" && seleccionado && (
        <RelanzarConvocatoria
          exp={seleccionado}
          onCerrar={() => setFormAbierto(null)}
          onConfirmar={(datos) => relanzarConvocatoria(seleccionado, datos)}
        />
      )}

      {formAbierto === "cambiarFechaCorteLegitimoAbono" && seleccionado && (
        <CambiarFechaCorteLegitimoAbono
          exp={seleccionado}
          renovacionEnTramite={expedientes.find(e => e.cadenaId === seleccionado.cadenaId && e.rol === "renovacion" && !esConvocatoriaFracasada(e))}
          onCerrar={() => setFormAbierto(null)}
          onConfirmar={(fechaVencimiento) => cambiarFechaCorteLegitimoAbono(seleccionado, fechaVencimiento)}
        />
      )}

      {formAbierto === "generarContratacionFracasada" && seleccionado && (
        <GenerarContratacionFracasada
          exp={seleccionado}
          onCerrar={() => setFormAbierto(null)}
          onConfirmarUnico={(datos) => generarContratacionFracasada(seleccionado, datos)}
          onConfirmarDividir={(grupos) => generarContratacionesFracasada(seleccionado, grupos)}
        />
      )}
    </div>
  );
}


