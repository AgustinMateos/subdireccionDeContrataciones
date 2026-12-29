"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Plus, Download, Trash2, ArrowRight, Users, Check, Printer, Ban, RotateCcw, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { ALERTA_ESTILO } from "@/lib/constants";
import { alertaDias } from "@/lib/diasEnSector";
import { fmtFecha } from "@/lib/utils";
import { hoyLocalISO } from "@/lib/mesaEntradas";
import { EMAIL_JEFA_SUBDIRECCION, fechaISO } from "@/lib/resoluciones";
import { esFechaISO } from "@/lib/diasHabiles";
import {
  AGENTES_ORDENES_COMPRA, QUIEN_LO_TIENE_OC, TIPOS_ORDEN_COMPRA, ESTADOS_ORDEN_COMPRA, PASES_ORDEN_COMPRA, PASOS_ORDEN_COMPRA,
  CONTROLADORES_ORDENES_COMPRA, numeroOCEntero, ordenesACorrer, avanceOC, cbuCargado, compararOrdenesCompra, fechaYQuien, numeroOCSiguiente, textoFechaYQuien, compararPorNumeroOC, diasEnOC, siguienteNumeroOC, diasParaVencerOC, pendienteDeVencimientoOC, esTerminadaOC, esFuerzaSeguridad, esCancelada, estaCerrada, ESTADO_CANCELADA, esPrioritariaOC, porVencerOC,
} from "@/lib/ordenesCompra";
import { fechasQueFaltan, informeOrdenesCompra } from "@/lib/informeOrdenesCompra";
import BotonAccion from "./BotonAccion";
import {
  AbrirTodos, BotonOpcion, CLASE_ENTRADA, Campo, ElegirDeLista as ElegirDeListaBase, ElegirDia, Entrada, Paso, Pregunta, SiNo, usePasos,
} from "./FormularioFacil";
import Paginacion, { OPCIONES_POR_PAGINA } from "./Paginacion";
import EtiquetasPrioridad from "./EtiquetasPrioridad";
import PanelNotificaciones44 from "./PanelNotificaciones44";
import { SelectRapido, FiltroColumna, DatoFicha } from "./PanelResoluciones";
import { expParaBuscar, mismoExp, normalizarExp } from "@/lib/numeroExpediente";

const norm = s => String(s || "").trim().toLowerCase();
const fecha = f => (f ? fmtFecha(fechaISO(f)) : "-");
const CLASE_INPUT = "w-full text-xs font-normal bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 hover:border-slate-500 transition-colors focus:outline-none focus:border-slate-500 placeholder:text-slate-400";

const ETIQUETA_CAMPO = { estado: "Estado", pase: "Pase", quienLoTiene: "Lo tiene" };
const CAMPOS_FECHA = ["fechaResol", "ingresoOC", "vencimientoOC"];

function filtroVacio() {
  return { exp: "", texto: "", tipo: "", agente: "", quien: "" };
}

const VACIO = {
  exp: "", numeroOC: "", ampliacionOC: "", prorrogaOC: "", agente: "", organismo: "", objeto: "", tipo: "",
  plazoEjecucion: "", inicioServicio: "", autoriza: "", numeroResol: "", fechaResol: "", proveedor: "", codigoProveedor: "",
  montoResolucion: "", montoAjustado: "", ingresoOC: "", vtoArt44: "", vencimientoOC: "", notificacion44: "",
  cbu: "", informe: "", contabilidad: "", controlada: "", firmaSol: "", notificada: "", itemPendiente: "",
  pase: "", quienLoTiene: "", estado: "", fechaPublicacion: "", observaciones: "", prioritario: false,
};

// En el alta, cada proveedor del expediente con su N° de OC y sus montos:
// se guarda una orden por proveedor.
const proveedorVacio = numeroOC => ({ numeroOC: numeroOC || "", proveedor: "", codigoProveedor: "", montoResolucion: "", seAjusta: false, montoAjustado: "", cbu: "" });

function aFormulario(e, numeroNuevo) {
  if (!e) return { ...VACIO, ...partesControlYFirma(VACIO), ingresoOC: hoyLocalISO(), autoriza: "AG", proveedores: [proveedorVacio(numeroNuevo)] };
  const f = {};
  for (const k of Object.keys(VACIO)) f[k] = e[k] ?? "";
  for (const k of CAMPOS_FECHA) f[k] = fechaISO(e[k]);
  Object.assign(f, partesControlYFirma(f));
  // El cuadro de observaciones es para agregar una nueva: las anteriores
  // quedan en el historial.
  f.observaciones = "";
  // Se ajusta si tiene un total distinto del de la resolución.
  f.seAjusta = !!f.montoAjustado && soloDigitos(f.montoAjustado) !== soloDigitos(f.montoResolucion);
  return f;
}

const soloDigitos = m => String(m || "").replace(/\D/g, "");

// Año para las fechas sin año de la planilla ("22/04 CARO"): el del ingreso.
const anioDe = f => Number(String(f.ingresoOC || "").slice(0, 4)) || new Date().getFullYear();
// Quien firma "A la firma de Sol" es Sol, salvo que diga otro nombre.
const firmoOtra = quien => !!quien && !/^SOL$/i.test(quien.trim());

// Control y firma por partes: fecha y quién (en la base siguen siendo un
// texto, como en la planilla).
function partesControlYFirma(f) {
  const control = fechaYQuien(f.controlada, anioDe(f));
  const firma = fechaYQuien(f.firmaSol, anioDe(f));
  return {
    controladaFecha: control.fecha || "", controladaPor: control.quien,
    firmaFecha: firma.fecha || "", firmaOtra: firmoOtra(firma.quien), firmaPor: firmoOtra(firma.quien) ? firma.quien : "",
  };
}

// "8/1/26" o "08/01/2026" → "2026-01-08"; lo que no es una fecha, null.
function deTextoFecha(t) {
  const m = String(t || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return null;
  const iso = (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  return esFechaISO(iso) ? iso : null;
}
const aTextoFecha = iso => iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);

// ---- Control y firma, pensados para completar sin dudas: preguntas
// claras, botones grandes con los nombres, "Hoy" a un toque y una frase
// que repite lo cargado. ----

// Nombres de las listas como se leen (las opciones se guardan como en la
// planilla, en mayúsculas).
const ETIQUETAS = {
  "EN TRAMITE": "En trámite", COMPLETO: "Completa", CANCELADA: "Cancelada", TECNICA: "Técnica", LICITACIONES: "Licitaciones",
  CONTABILIDAD: "Contabilidad", SUBDIRECCION: "Subdirección", PROVISION: "Provisión", SERVICIO: "Servicio",
};
const etiqueta = o => ETIQUETAS[o] || (o.length > 3 ? o.charAt(0) + o.slice(1).toLowerCase() : o);

function ElegirDeLista(props) {
  return <ElegirDeListaBase etiqueta={etiqueta} {...props} />;
}

function ElegirPersona({ valor, onChange }) {
  return <ElegirDeLista opciones={CONTROLADORES_ORDENES_COMPRA} valor={valor} onChange={onChange} otro="Otra persona" />;
}

// Un día guardado como texto "dd/mm/aaaa", como en la planilla. Si lo
// cargado no es una fecha sola ("19/12/2025 y 9-1-26 a contab."), se
// muestra tal cual hasta que se elija un día. `extras`: botones como
// "No lleva".
function ElegirDiaTexto({ valor, onChange, extras = [] }) {
  const t = String(valor || "").trim();
  const { fecha: dia, quien: resto } = fechaYQuien(t);
  const extra = extras.find(x => x.valor.toUpperCase() === t.toUpperCase());
  const soloFecha = !!dia && !resto;
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <ElegirDia valor={soloFecha ? dia : ""} onChange={v => onChange(v ? aTextoFecha(v) : "")} />
        {extras.map(x => <BotonOpcion key={x.valor} elegido={extra === x} onClick={() => onChange(x.valor)}>{x.etiqueta}</BotonOpcion>)}
      </div>
      {t && !soloFecha && !extra && (
        <p className="text-sm text-amber-800">
          Está anotado: «{t}». Si elegís un día, se reemplaza.{" "}
          <button type="button" onClick={() => onChange("")} className="underline">Borrar</button>
        </p>
      )}
    </div>
  );
}

// Ampliación o prórroga de otra OC: primero qué es, después de cuál.
function ElegirAmpliacion({ f, set }) {
  const [tipo, setTipo] = useState(f.ampliacionOC ? "ampliacionOC" : f.prorrogaOC ? "prorrogaOC" : "");
  function elegir(t) {
    setTipo(t);
    for (const k of ["ampliacionOC", "prorrogaOC"]) if (k !== t && f[k]) set(k, "");
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <BotonOpcion elegido={!tipo} onClick={() => elegir("")}>No</BotonOpcion>
        <BotonOpcion elegido={tipo === "ampliacionOC"} onClick={() => elegir("ampliacionOC")}>Sí, es una ampliación</BotonOpcion>
        <BotonOpcion elegido={tipo === "prorrogaOC"} onClick={() => elegir("prorrogaOC")}>Sí, es una prórroga</BotonOpcion>
      </div>
      {tipo && (
        <div className="max-w-xs">
          <p className="text-sm text-slate-600 mb-1">¿De qué orden de compra?</p>
          <Entrada valor={f[tipo]} onChange={v => set(tipo, v)} ejemplo="53/26" autoFocus />
        </div>
      )}
    </div>
  );
}

// En un alta, los proveedores están en `proveedores`.
const esDeFuerza = f => esFuerzaSeguridad({ objeto: f.objeto, proveedor: f.proveedores ? f.proveedores.map(p => p.proveedor).join(" ") : f.proveedor });

// Vencimientos del art. 44 y de la OC: se calculan solos (con la fecha de
// la resolución); se pueden corregir a mano. Al corregir el del art. 44,
// el de la OC se vuelve a calcular desde ese día (y se puede corregir igual).
function Vencimientos({ f, set, aviso, onRecalcular, onCambiarArt44 }) {
  const [corregir, setCorregir] = useState(false);
  const noLleva = /^NO\b/i.test(String(f.vtoArt44 || "").trim());
  if (esDeFuerza(f)) {
    return <p className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-sm text-slate-700">Es de una fuerza de seguridad: la orden de compra no vence y no se notifica el art. 44.</p>;
  }
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-3">
      <div>
        <p className="text-sm text-slate-700 mb-1.5">¿Lleva art. 44?</p>
        <SiNo valor={!noLleva} si="Sí" no="No lleva"
          onChange={v => { set("vtoArt44", v ? "" : "NO LLEVA"); if (v) onRecalcular({ ...f, vtoArt44: "" }); }} />
      </div>
      {!noLleva && (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <p className="text-sm text-slate-600">Vence el art. 44</p>
              {corregir ? <ElegirDiaTexto valor={f.vtoArt44} onChange={onCambiarArt44} />
                : <p className="text-lg font-semibold text-slate-900">{f.vtoArt44 || "Falta la fecha de la resolución"}</p>}
            </div>
            <div>
              <p className="text-sm text-slate-600">Vence la orden de compra</p>
              {corregir ? <ElegirDia valor={f.vencimientoOC} onChange={v => set("vencimientoOC", v)} />
                : <p className="text-lg font-semibold text-slate-900">{f.vencimientoOC ? fecha(f.vencimientoOC) : "Falta la fecha de la resolución"}</p>}
            </div>
          </div>
          <p className="text-xs text-slate-500">
            {aviso || "Se calculan solos, en días hábiles, al poner la fecha de la resolución."}{" "}
            <button type="button" onClick={() => setCorregir(!corregir)} className="underline text-slate-700">{corregir ? "Listo" : "Corregir a mano"}</button>
          </p>
        </>
      )}
    </div>
  );
}

// CBU: cargado, pedido (con la fecha de hoy) o no.
function ElegirCBU({ valor, onChange }) {
  const t = String(valor || "").trim();
  const estado = cbuCargado({ cbu: t }) ? "si" : /PEDI/i.test(t) ? "pedido" : "no";
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        <BotonOpcion elegido={estado === "si"} onClick={() => onChange("OK")}>Sí, está cargado</BotonOpcion>
        <BotonOpcion elegido={estado === "pedido"} onClick={() => estado !== "pedido" && onChange("PEDIDO " + aTextoFecha(hoyLocalISO()))}>Se pidió</BotonOpcion>
        <BotonOpcion elegido={estado === "no"} onClick={() => onChange("")}>No</BotonOpcion>
      </div>
      {estado === "pedido" && <p className="text-sm text-slate-500">Anotado: «{t}»</p>}
    </div>
  );
}

// Proveedores de una OC nueva: uno por fila, cada uno con su N° de OC
// (el siguiente al anterior), sus montos y su CBU.
function ProveedoresOC({ proveedores, onChange }) {
  const cambiar = (i, cambios) => onChange(proveedores.map((p, j) => (j === i ? { ...p, ...cambios } : p)));
  return (
    <div className="space-y-3">
      {proveedores.map((p, i) => (
        <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">{proveedores.length > 1 ? "Proveedor " + (i + 1) : "Proveedor"}</p>
            {proveedores.length > 1 && (
              <button type="button" onClick={() => onChange(proveedores.filter((_, j) => j !== i))} className="text-sm text-red-700 underline">Quitar</button>
            )}
          </div>
          <Campo pregunta="N° de orden de compra" ayuda={i === 0 ? "Ya viene puesto el que sigue al último cargado." : ""}>
            <Entrada valor={p.numeroOC} onChange={v => cambiar(i, { numeroOC: v })} ejemplo="146" />
          </Campo>
          <Campo pregunta="Proveedor">
            <Entrada valor={p.proveedor} onChange={v => cambiar(i, { proveedor: v })} ejemplo="LIMPRO SAS" />
          </Campo>
          <Campo pregunta="Código de proveedor">
            <Entrada valor={p.codigoProveedor} onChange={v => cambiar(i, { codigoProveedor: v })} ejemplo="12345" />
          </Campo>
          <Campo pregunta="Monto de la resolución">
            <Entrada valor={p.montoResolucion} onChange={v => cambiar(i, { montoResolucion: v })} ejemplo="$ 49.355.142,75" />
          </Campo>
          <Campo pregunta="¿El monto cambió para la orden de compra?">
            <SiNo valor={!!p.seAjusta} si="Sí, se ajustó" no="No, es el mismo"
              onChange={v => cambiar(i, { seAjusta: v, montoAjustado: v ? p.montoAjustado : "" })} />
            {p.seAjusta && <div className="mt-2"><Entrada valor={p.montoAjustado} onChange={v => cambiar(i, { montoAjustado: v })} ejemplo="$ 51.000.000,00" /></div>}
          </Campo>
          <Campo pregunta="¿Está cargado el CBU?" ancho>
            <ElegirCBU valor={p.cbu} onChange={v => cambiar(i, { cbu: v })} />
          </Campo>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...proveedores, proveedorVacio(numeroOCSiguiente(proveedores.at(-1)?.numeroOC))])}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50">
        <Plus size={15} /> Agregar otro proveedor del mismo expediente
      </button>
      {proveedores.length > 1 && (
        <p className="text-xs text-slate-500">Se guardan {proveedores.length} órdenes de compra, una por proveedor, con el resto de los datos iguales.</p>
      )}
    </div>
  );
}

// Ficha del expediente para imprimir (la carátula de papel del
// departamento): por cada orden de compra, su N°, el código y el nombre del
// proveedor y si tiene CBU; si es provisión o servicio. Arriba de todo, el vencimiento grande y debajo
// ingreso, vto. art. 44, vto. OC e inicio del servicio. Si es prioritaria (estrella) o
// está en el Plan de Obras, lo dice bien grande arriba. Junta todas las OC
// del mismo expediente (en el alta, las de cada proveedor cargado).
// Mismo expediente para la ficha: igual o con algún N° de expediente en
// común ("13-06148/2026-LA" y "13-06148/2026").
const numerosExp = t => normalizarExp(String(t || "")).match(/\d{2}-\d{5,6}\/\d{4}/g) || [];
function deLaFicha(a, b) {
  if (mismoExp(a, b)) return true;
  const nb = numerosExp(b);
  return numerosExp(a).some(n => nb.includes(n));
}

function ordenesDeLaFicha(f, inicial, ordenes) {
  // Las ya guardadas del expediente y la que se está editando (o, en el
  // alta, los proveedores que se están cargando), de menor a mayor N° de OC.
  const guardadas = (ordenes || []).filter(o => o.id !== inicial?.id && deLaFicha(o.exp, f.exp));
  return [...(f.proveedores || [f]), ...guardadas].sort((a, b) => compararPorNumeroOC(b, a));
}

function imprimirFicha(f, ocs, enPlanObras) {
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const vacio = '<span class="linea"></span>';
  const dato = v => (v ? "<b>" + esc(v) + "</b>" : vacio);
  const anio = (fechaISO(f.ingresoOC) || hoyLocalISO()).slice(0, 4);
  const fuerza = esDeFuerza(f);
  const vtoOC = fuerza ? "" : fechaISO(f.vencimientoOC);
  // Provisión o servicio (se guarda PROVISION / SERVICIO).
  const tipoOC = /SERVICIO/i.test(f.tipo) ? "SERVICIO" : /PROVISI/i.test(f.tipo) ? "PROVISIÓN" : String(f.tipo || "").trim().toUpperCase();
  const [dd, mm, aa] = vtoOC ? [vtoOC.slice(8, 10), vtoOC.slice(5, 7), vtoOC.slice(0, 4)] : ["", "", ""];
  const bloque = o => `
    <div class="oc">
      <div>OC N° ${dato(o.numeroOC)} &nbsp; Nro. prov. ${dato(o.codigoProveedor)} &nbsp; CBU: <b>${cbuCargado(o) ? "SI" : "NO"}</b></div>
      <div>Nom. ${dato(o.proveedor)}</div>
    </div>`;
  // Como en el papel: hasta 6 OC a la izquierda; el resto, arriba a la derecha.
  const izquierda = ocs.slice(0, 6), derecha = ocs.slice(6);
  const ventana = window.open("", "_blank", "width=800,height=1000");
  if (!ventana) return false;
  ventana.document.write(`<!DOCTYPE html>
    <html lang="es"><head><meta charset="utf-8"><title>Ficha ${esc(f.exp)}</title>
    <style>
      body { font-family: "Times New Roman", serif; font-size: 15px; color: #000; margin: 0; }
      .ficha { border: 2px solid #000; max-width: 720px; margin: 0 auto; }
      .exp { padding: 6px 10px; border-bottom: 1px solid #000; font-size: 13px; display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
      .exp .tipo { font-family: Arial, sans-serif; font-size: 16px; font-weight: bold; letter-spacing: 1px; white-space: nowrap; }
      .cuerpo { display: grid; grid-template-columns: 1fr 1fr; }
      .col { padding: 8px 10px; }
      .col + .col { border-left: 1px solid #000; }
      .cabecera { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 6px; }
      .oc { padding: 6px 0; line-height: 1.7; border-bottom: 1px solid #000; }
      .oc:last-child { border-bottom: 0; }
      .cuerpo.una { grid-template-columns: 1fr; }
      .prioridad { display: flex; gap: 10px; justify-content: center; padding: 8px 10px; border-bottom: 2px solid #000; }
      .prioridad span { font-family: Arial, sans-serif; font-size: 26px; font-weight: bold; letter-spacing: 1px; padding: 4px 14px; border: 3px solid #000; border-radius: 6px; }
      .prioridad .estrella { font-size: 32px; line-height: 1; vertical-align: -3px; }
      .pie { display: grid; grid-template-columns: 1fr 1fr; border-top: 2px solid #000; border-bottom: 2px solid #000; }
      .pie div { padding: 6px 10px; line-height: 1.6; }
      .pie div:nth-child(odd) { border-right: 1px solid #000; }
      .pie div:nth-child(-n+2) { border-bottom: 1px solid #000; }
      .linea { display: inline-block; min-width: 90px; border-bottom: 1px dotted #000; }
      b { font-weight: bold; }
      .vence { text-align: center; padding: 14px 10px 18px; }
      .vence h2 { font-family: Arial, sans-serif; font-size: 64px; margin: 0 0 12px; letter-spacing: 2px; }
      .vence .dia { font-family: Arial, sans-serif; font-size: 44px; font-weight: bold; }
      @page { margin: 12mm; }
    </style></head>
    <body><div class="ficha">
      ${esCancelada(f) ? '<div class="prioridad"><span>OC CANCELADA</span></div>' : ""}
      ${f.prioritario || enPlanObras ? `<div class="prioridad">
        ${f.prioritario ? '<span><span class="estrella">&#9733;</span> PRIORITARIO</span>' : ""}
        ${enPlanObras ? "<span>PLAN DE OBRAS</span>" : ""}
      </div>` : ""}
      <div class="vence">
        <h2>${fuerza ? "NO VENCE" : "VENCE:"}</h2>
        <div class="dia">${fuerza ? "" : vtoOC ? esc(dd) + " / " + esc(mm) + " / " + esc(aa) : "____ / ____ / ____"}</div>
      </div>
      <div class="pie">
        <div>INGRESO: ${dato(f.ingresoOC ? fecha(f.ingresoOC) : "")}</div>
        <div>VTO ART 44: ${dato(fuerza ? "NO LLEVA" : f.vtoArt44)}</div>
        <div>VTO OC: ${dato(fuerza ? "NO VENCE" : vtoOC ? fecha(vtoOC) : "")}</div>
        <div>INICIO SERV: ${dato(f.inicioServicio)}</div>
      </div>
      <div class="exp"><span>Expediente: <b>${esc(f.exp)}</b>${f.objeto ? " · " + esc(f.objeto) : ""}</span><span class="tipo">${tipoOC ? esc(tipoOC) : "PROVISIÓN / SERVICIO: " + vacio}</span></div>
      <div class="cuerpo${derecha.length ? "" : " una"}">
        <div class="col">
          <div class="cabecera"><span>AÑO: ${anio}</span><span>(CBU)</span></div>
          <div>${izquierda.map(bloque).join("")}</div>
        </div>
        ${derecha.length ? '<div class="col"><div>' + derecha.map(bloque).join("") + "</div></div>" : ""}
      </div>
    </div></body></html>`);
  ventana.document.close();
  ventana.focus();
  ventana.print();
  ventana.onafterprint = () => ventana.close();
  return true;
}

function BotonImprimirFicha({ onClick }) {
  return (
    <div className="md:col-span-2">
      <button type="button" onClick={onClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50">
        <Printer size={16} /> Imprimir ficha
      </button>
      <p className="mt-1 text-xs text-slate-500">Con el ingreso, los vencimientos y todas las órdenes de compra del expediente (N°, código y nombre del proveedor, CBU).</p>
    </div>
  );
}

// Pasos del circuito hechos y por hacer.
function AvanceCircuito({ f }) {
  const { hechos } = avanceOC(f);
  return (
    <div className="flex flex-wrap gap-1.5">
      {PASOS_ORDEN_COMPRA.map((p, i) => (
        <span key={p.campo} className={"inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border " +
          (i < hechos ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-500")}>
          {i < hechos ? <Check size={12} /> : <span className="w-3 text-center">{i + 1}</span>} {p.etiqueta}
        </span>
      ))}
    </div>
  );
}

// Lo que se ve de cada paso cuando está cerrado.
function resumenPaso(n, f) {
  const partes = {
    1: [f.exp, f.numeroResol && "Resol. " + f.numeroResol, f.fechaResol && fecha(f.fechaResol)],
    2: [f.objeto, f.organismo, f.tipo && etiqueta(f.tipo)],
    3: f.proveedores
      ? [...f.proveedores.map(p => [p.numeroOC && "OC " + p.numeroOC, p.proveedor].filter(Boolean).join(" ")), f.agente && "Agente: " + f.agente]
      : [f.numeroOC && "OC " + f.numeroOC, f.proveedor, f.agente && "Agente: " + f.agente],
    4: [avanceOC(f).hechos + " de " + PASOS_ORDEN_COMPRA.length + " pasos hechos", f.estado && etiqueta(f.estado.toUpperCase())],
  }[n];
  return partes.filter(Boolean).join(" · ");
}

function Tarjeta({ titulo, resumen, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
      <h4 className="text-base font-semibold text-slate-900">{titulo}</h4>
      {children}
      <p className={"text-sm rounded-lg px-3 py-2 " + (resumen.listo ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-white text-slate-500 border border-slate-200")}>
        {resumen.texto}
      </p>
    </div>
  );
}

function TarjetaControl({ f, onCambio }) {
  const quien = f.controladaPor, dia = f.controladaFecha;
  const texto = quien && dia ? "Controlada por " + quien + " el " + fecha(dia) + "."
    : quien ? "Falta elegir el día en que la controló." : dia ? "Falta elegir quién la controló." : "Todavía no se controló.";
  return (
    <Tarjeta titulo="1. Control de la orden de compra" resumen={{ listo: !!(quien && dia), texto }}>
      <div><Pregunta>¿Quién la controló?</Pregunta><ElegirPersona valor={quien} onChange={v => onCambio({ controladaPor: v })} /></div>
      <div><Pregunta>¿Qué día la controló?</Pregunta><ElegirDia valor={dia} onChange={v => onCambio({ controladaFecha: v })} /></div>
    </Tarjeta>
  );
}

function TarjetaFirma({ f, onCambio }) {
  const dia = f.firmaFecha, otra = !!f.firmaOtra, quien = f.firmaPor;
  const texto = !dia ? "Todavía no pasó a la firma."
    : !otra ? "La firmó Sol el " + fecha(dia) + "."
    : quien ? "La firmó " + quien + " (en lugar de Sol) el " + fecha(dia) + "." : "Falta elegir quién la firmó.";
  return (
    <Tarjeta titulo="2. Firma" resumen={{ listo: !!dia && (!otra || !!quien), texto }}>
      <div><Pregunta>¿Qué día pasó a la firma?</Pregunta><ElegirDia valor={dia} onChange={v => onCambio({ firmaFecha: v })} /></div>
      <div>
        <Pregunta>¿La firmó Sol?</Pregunta>
        <div className="flex flex-wrap gap-2">
          <BotonOpcion elegido={!otra} onClick={() => onCambio({ firmaOtra: false, firmaPor: "" })}>Sí, la firmó Sol</BotonOpcion>
          <BotonOpcion elegido={otra} onClick={() => onCambio({ firmaOtra: true })}>No, Sol no estaba</BotonOpcion>
        </div>
      </div>
      {otra && <div><Pregunta>¿Quién la firmó?</Pregunta><ElegirPersona valor={quien} onChange={v => onCambio({ firmaPor: v })} /></div>}
    </Tarjeta>
  );
}

// Chip del vencimiento de la OC: vencida, por vencer o en plazo.
function Vencimiento({ e }) {
  const d = diasParaVencerOC(e);
  if (esFuerzaSeguridad(e)) return <span className="text-slate-400">No vence</span>;
  if (fechasQueFaltan(e).vencimientoOC) return <span className={"text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap " + ALERTA_ESTILO.amarillo}>sin fecha</span>;
  if (!e.vencimientoOC) return <span className="text-slate-400">-</span>;
  const estilo = d == null ? "" : d < 0 ? ALERTA_ESTILO.rojo : porVencerOC(e) ? ALERTA_ESTILO.amarillo : "";
  return (
    <span className="whitespace-nowrap">
      {fecha(e.vencimientoOC)}
      {d != null && (d < 0 || porVencerOC(e)) && (
        <span className={"ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded border " + estilo}>
          {d < 0 ? "vencida hace " + -d + " d" : d === 0 ? "vence hoy" : "en " + d + " d"}
        </span>
      )}
    </span>
  );
}

// Alta / edición de una orden de compra, en dos solapas: los datos y el
// circuito (con el historial). Al editar, la jefa ve todo como ficha:
// solo cambia la prioridad (la asignación la hace el departamento).
// Agregar un proveedor que faltó a un expediente ya cargado: una OC nueva
// con los datos del expediente. El N° viene a continuación de las del
// expediente; si ya lo tiene otra OC (otro expediente cargado después), esa
// y todas las siguientes se corren +1 al guardar.
// Sugerencias de N° y qué OC tiene el elegido (y cuáles se correrían).
function numerosParaProveedorNuevo(base, ordenes, numeroElegido) {
  const delExpediente = ordenes.filter(o => deLaFicha(o.exp, base.exp));
  const ultimo = Math.max(0, ...delExpediente.map(o => numeroOCEntero(o.numeroOC) ?? 0));
  const numero = String(numeroElegido || "").trim();
  const ocupada = numero ? ordenes.find(o => String(o.numeroOC || "").trim() === numero) : null;
  return {
    aContinuacion: ultimo ? String(ultimo + 1) : "",
    libre: siguienteNumeroOC(ordenes),
    numero,
    ocupada,
    corren: ocupada ? ordenesACorrer(ordenes, numero) : [],
  };
}

// El recuadro del proveedor nuevo (lo guarda el botón de abajo de la ficha).
// `valor`: null (cerrado) o los datos del proveedor.
function AgregarProveedorOC({ base, ordenes, valor, onChange }) {
  if (!valor) {
    const { aContinuacion, libre } = numerosParaProveedorNuevo(base, ordenes, "");
    return (
      <div>
        <button type="button" onClick={() => onChange(proveedorVacio(aContinuacion || libre))}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50">
          <Plus size={15} /> Agregar proveedor a este expediente
        </button>
        <p className="mt-1 text-xs text-slate-500">Si faltó un proveedor: se carga en su propia OC, con los mismos datos del expediente.</p>
      </div>
    );
  }
  const p = valor;
  const { aContinuacion, libre, numero, ocupada, corren } = numerosParaProveedorNuevo(base, ordenes, p.numeroOC);
  const cambiar = cambios => onChange({ ...p, ...cambios });
  const maximo = corren.length ? Math.max(...corren.map(o => numeroOCEntero(o.numeroOC))) : null;
  return (
    <div className="rounded-lg border-2 border-slate-800 bg-slate-50/60 p-3 grid md:grid-cols-2 gap-3">
      <div className="md:col-span-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">Proveedor nuevo del expediente {base.exp}</p>
        <button type="button" onClick={() => onChange(null)} className="text-sm text-slate-600 underline">Cancelar</button>
      </div>
      <p className="md:col-span-2 -mt-1 text-xs text-slate-600">Al terminar, tocá <b>{ocupada ? "Agregar y correr las OC siguientes" : "Agregar proveedor"}</b> abajo.</p>
      <Campo pregunta="N° de orden de compra" ancho>
        <Entrada valor={p.numeroOC} onChange={v => cambiar({ numeroOC: v })} ejemplo="146" />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {aContinuacion && (
            <button type="button" onClick={() => cambiar({ numeroOC: aContinuacion })}
              className={"px-2.5 py-1 rounded-md border text-xs font-medium " + (numero === aContinuacion ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500")}>
              A continuación de las de este expediente: {aContinuacion}
            </button>
          )}
          {libre !== aContinuacion && (
            <button type="button" onClick={() => cambiar({ numeroOC: libre })}
              className={"px-2.5 py-1 rounded-md border text-xs font-medium " + (numero === libre ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500")}>
              Siguiente libre: {libre}
            </button>
          )}
        </div>
        {ocupada && (numeroOCEntero(numero) == null ? (
          <p className="mt-2 text-xs text-red-700">El N° {numero} ya lo tiene el expediente {ocupada.exp}: elegí otro.</p>
        ) : (
          <p className="mt-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-2">
            El N° {numero} lo tiene la OC del expediente <b>{ocupada.exp}</b>{ocupada.proveedor ? " (" + ocupada.proveedor + ")" : ""}. Al agregar el proveedor,
            esa y las siguientes se corren +1: {corren.length === 1 ? "1 OC" : corren.length + " OC"} (la {numero} pasa a {numeroOCEntero(numero) + 1}
            {corren.length > 1 ? ", …, la " + maximo + " pasa a " + (maximo + 1) : ""}). Queda anotado en el historial de cada una.
          </p>
        ))}
      </Campo>
      <Campo pregunta="Proveedor">
        <Entrada valor={p.proveedor} onChange={v => cambiar({ proveedor: v })} ejemplo="LIMPRO SAS" />
      </Campo>
      <Campo pregunta="Código de proveedor">
        <Entrada valor={p.codigoProveedor} onChange={v => cambiar({ codigoProveedor: v })} ejemplo="12345" />
      </Campo>
      <Campo pregunta="Monto de la resolución">
        <Entrada valor={p.montoResolucion} onChange={v => cambiar({ montoResolucion: v })} ejemplo="$ 49.355.142,75" />
      </Campo>
      <Campo pregunta="¿El monto cambió para la orden de compra?">
        <SiNo valor={!!p.seAjusta} si="Sí, se ajustó" no="No, es el mismo" onChange={v => cambiar({ seAjusta: v, montoAjustado: v ? p.montoAjustado : "" })} />
        {p.seAjusta && <div className="mt-2"><Entrada valor={p.montoAjustado} onChange={v => cambiar({ montoAjustado: v })} ejemplo="$ 51.000.000,00" /></div>}
      </Campo>
      <Campo pregunta="¿Está cargado el CBU?" ancho>
        <ElegirCBU valor={p.cbu} onChange={v => cambiar({ cbu: v })} />
      </Campo>
    </div>
  );
}

export function FormularioOrdenCompra({ inicial, numeroNuevo, esJefa, ordenes, onCerrar, onGuardar, onEliminar, onProveedorAgregado, onCancelar }) {
  const [f, setF] = useState(() => aFormulario(inicial, numeroNuevo));
  // Para saber si hay cambios sin guardar (antes de agregar un proveedor).
  const [alAbrir] = useState(() => JSON.stringify(aFormulario(inicial, numeroNuevo)));
  const hayCambios = JSON.stringify(f) !== alAbrir;
  // Proveedor nuevo del expediente (null: recuadro cerrado). Con el recuadro
  // abierto, el botón de abajo lo agrega en vez de guardar la ficha.
  const [proveedorNuevo, setProveedorNuevo] = useState(null);
  const infoNuevo = proveedorNuevo && inicial ? numerosParaProveedorNuevo(inicial, ordenes || [], proveedorNuevo.numeroOC) : null;
  const [solapa, setSolapa] = useState("datos");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const cancelada = !!inicial && esCancelada(inicial);
  async function cancelarOC(valor) {
    setGuardando(true);
    await onCancelar(valor);
    setGuardando(false);
  }
  const [versionAlAbrir] = useState(inicial?.actualizadoEn);
  const cambioMientrasEditaba = !!inicial && inicial.actualizadoEn !== versionAlAbrir;
  const fijo = esJefa && !!inicial;
  const [avisoVencimientos, setAvisoVencimientos] = useState("");
  // Pasos abiertos: en una orden nueva, el primero; en una cargada, el
  // seguimiento (y la jefa, también la orden, donde marca la prioridad).
  const pasos = usePasos(!inicial ? { 1: true } : fijo ? { 3: true, 4: true } : { 4: true }, n => resumenPaso(n, f));
  const paso = pasos.paso;

  function set(campo, valor) {
    setF(prev => ({ ...prev, [campo]: valor }));
    setError("");
    if (campo === "fechaResol" || campo === "notificacion44") recalcularVencimientos({ ...f, [campo]: valor });
  }

  // Cambia una parte del control o de la firma y arma el texto que se
  // guarda: "dd/mm/aaaa QUIÉN" (la firma de Sol, solo la fecha).
  function setControlYFirma(cambios) {
    setF(prev => {
      const n = { ...prev, ...cambios };
      if ("controladaFecha" in cambios || "controladaPor" in cambios) n.controlada = textoFechaYQuien(n.controladaFecha, n.controladaPor);
      if ("firmaFecha" in cambios || "firmaOtra" in cambios || "firmaPor" in cambios) {
        n.firmaSol = textoFechaYQuien(n.firmaFecha, n.firmaOtra ? n.firmaPor : "");
      }
      return n;
    });
    setError("");
  }

  // Al cambiar la fecha de la resolución o la de notificación del art. 44,
  // los vencimientos se calculan solos en días hábiles (se pueden
  // corregir a mano). Si no lleva art. 44, no se tocan.
  async function recalcularVencimientos(nuevo) {
    const publicacion = nuevo.fechaResol;
    const notificacion = deTextoFecha(nuevo.notificacion44);
    if (!esFechaISO(publicacion) || esDeFuerza(nuevo) || /^NO\b/i.test(String(nuevo.vtoArt44 || "").trim())) return;
    setAvisoVencimientos("Calculando vencimientos...");
    try {
      const res = await fetch("/api/ordenes-compra/vencimientos?publicacion=" + publicacion + (notificacion ? "&notificacion44=" + notificacion : ""));
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      // Si mientras tanto cambiaron las fechas, este cálculo ya no vale.
      setF(prev => (prev.fechaResol === publicacion && deTextoFecha(prev.notificacion44) === notificacion
        ? { ...prev, vtoArt44: aTextoFecha(data.fechaArt44), vencimientoOC: data.fechaLimiteOC }
        : prev));
      setAvisoVencimientos("Vencimientos calculados en días hábiles" + (notificacion ? " (la OC, desde la notificación del art. 44)" : "") + ".");
    } catch (err) {
      setAvisoVencimientos("No se pudieron calcular los vencimientos" + (err.message ? ": " + err.message : "") + ". Cargalos a mano.");
    }
  }

  // Vencimiento del art. 44 corregido a mano: la OC vence 10 días hábiles
  // después. Si el art. 44 ya se notificó, la OC corre desde la
  // notificación y no se toca.
  async function cambiarArt44(valor) {
    set("vtoArt44", valor);
    const art44 = deTextoFecha(valor);
    if (!esFechaISO(art44) || esFechaISO(deTextoFecha(f.notificacion44))) return;
    setAvisoVencimientos("Calculando el vencimiento de la orden de compra...");
    try {
      const res = await fetch("/api/ordenes-compra/vencimientos?art44=" + art44);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setF(prev => (deTextoFecha(prev.vtoArt44) === art44 && !esFechaISO(deTextoFecha(prev.notificacion44))
        ? { ...prev, vencimientoOC: data.fechaLimiteOC }
        : prev));
      setAvisoVencimientos("La orden de compra se calculó desde el vencimiento del art. 44 que cargaste.");
    } catch (err) {
      setAvisoVencimientos("No se pudo calcular el vencimiento de la OC" + (err.message ? ": " + err.message : "") + ". Cargalo a mano.");
    }
  }

  function imprimir() {
    // Plan de Obras: lo marca el servidor en las OC guardadas; en un alta, por otra OC del mismo expediente.
    const enPlanObras = !!inicial?.enPlanObras || (ordenes || []).some(o => o.enPlanObras && deLaFicha(o.exp, f.exp));
    if (!imprimirFicha(f, ordenesDeLaFicha(f, inicial, ordenes), enPlanObras)) setError("El navegador bloqueó la ventana de impresión: permití las ventanas emergentes.");
  }

  async function agregarProveedor() {
    const p = proveedorNuevo;
    if (hayCambios) { setError("Guardá primero los cambios de la ficha (o cancelá el proveedor nuevo)."); return; }
    if (!String(p.proveedor || "").trim()) { setError("Completá el proveedor."); return; }
    if (infoNuevo.ocupada && numeroOCEntero(infoNuevo.numero) == null) { setError("El N° " + infoNuevo.numero + " ya lo tiene el expediente " + infoNuevo.ocupada.exp + ": elegí otro."); return; }
    setGuardando(true);
    try {
      const res = await fetch("/api/ordenes-compra/" + inicial.id + "/proveedor", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p, montoAjustado: p.seAjusta ? p.montoAjustado : p.montoResolucion, correr: !!infoNuevo.ocupada }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "No se pudo agregar el proveedor"); return; }
      onProveedorAgregado(data);
    } catch {
      setError("Sin conexión: no se agregó el proveedor");
    } finally {
      setGuardando(false);
    }
  }

  async function guardar() {
    if (proveedorNuevo) { agregarProveedor(); return; }
    if (!f.exp.trim() || !f.objeto.trim()) { setError("Completá N° de expediente y objeto."); setSolapa("datos"); pasos.abrir(1, 2); return; }
    setGuardando(true);
    // Sin observación nueva, queda la última que tenía.
    // Sin ajuste, el total para la O/C es el mismo monto de la resolución.
    // En el alta, una orden por proveedor.
    const { proveedores, ...datos } = f;
    const res = await onGuardar({
      ...datos,
      montoAjustado: f.seAjusta ? f.montoAjustado : f.montoResolucion,
      observaciones: f.observaciones.trim() || inicial?.observaciones || "",
      ...(proveedores && {
        proveedores: proveedores.map(p => ({ ...p, montoAjustado: p.seAjusta ? p.montoAjustado : p.montoResolucion })),
      }),
    });
    setGuardando(false);
    if (res?.error) setError(res.error);
  }

  async function eliminar() {
    setGuardando(true);
    await onEliminar();
    setGuardando(false);
  }

  const historial = [...(inicial?.movimientos || [])].reverse();
  const dias = inicial ? diasEnOC(inicial) : null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={guardando ? undefined : onCerrar} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[min(92vh,860px)] flex flex-col overflow-hidden">
        <div className="px-6 pt-4 border-b border-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                {inicial ? <>Orden de compra {inicial.numeroOC ? "N° " + inicial.numeroOC : ""} · <span className="font-mono">{inicial.exp}</span></> : "Nueva orden de compra"}
              </h2>
              {inicial && <p className="text-xs text-slate-500 truncate" title={inicial.objeto}>{[inicial.proveedor, inicial.objeto, inicial.organismo].filter(Boolean).join(" · ")}</p>}
              {inicial && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <EtiquetasPrioridad expediente={inicial} />
                  {[avanceOC(inicial).etapa, inicial.tipo, inicial.pase && "Pase: " + inicial.pase].filter(Boolean).map(t => (
                    <span key={t} className="mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-700">{t}</span>
                  ))}
                  {dias != null && (
                    <span className={"mt-1 text-[11px] font-medium px-2 py-0.5 rounded border " + ALERTA_ESTILO[alertaDias(dias)]}>{dias} día{dias !== 1 ? "s" : ""} en OC</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {inicial && !esJefa && onCancelar && (cancelada ? (
                <button onClick={() => cancelarOC(false)} disabled={guardando} title="Volver a ponerla en trámite"
                  className="flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 text-slate-700 text-xs font-medium"><RotateCcw size={15} /> Reactivar</button>
              ) : (
                <button onClick={() => setConfirmarCancelar(true)} title="Cancelar la orden de compra"
                  className="flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 text-slate-600 text-xs font-medium"><Ban size={15} /> Cancelar OC</button>
              ))}
              {inicial && (
                <button onClick={() => setConfirmarEliminar(true)} title="Eliminar" className="p-1.5 rounded-md hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
              )}
              <button onClick={onCerrar} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"><X size={18} /></button>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-3">
            {[
              { id: "datos", etiqueta: "Datos de la orden" },
              { id: "circuito", etiqueta: "Observaciones e historial" + (inicial ? " (" + historial.length + ")" : "") },
            ].map(t => (
              <button key={t.id} type="button" onClick={() => setSolapa(t.id)}
                className={"px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors " +
                  (solapa === t.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
                {t.etiqueta}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cambioMientrasEditaba && (
            <div className="border border-amber-300 bg-amber-50 rounded-md p-3 text-sm text-amber-900">
              Esta orden cambió mientras la tenías abierta (la modificó otra persona). Cerrá sin guardar y volvé a abrirla para ver los cambios; si guardás ahora, se pisan con lo que tenés en pantalla.
            </div>
          )}
          {cancelada && (
            <div className="border border-slate-300 bg-slate-100 rounded-md p-3 text-sm text-slate-700 flex items-center gap-2">
              <Ban size={16} className="text-slate-500 shrink-0" /> Esta orden de compra está <b>cancelada</b>. Queda en el cuadro en gris; con &quot;Reactivar&quot; vuelve a estar en trámite.
            </div>
          )}
          {confirmarCancelar && !cancelada && (
            <div className="border border-slate-300 bg-slate-50 rounded-md p-3 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-800">¿Cancelar esta orden de compra? Queda en el cuadro con la etiqueta &quot;Cancelada&quot; y en gris, y deja de contar para vencimientos y días en el sector.</p>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => setConfirmarCancelar(false)} disabled={guardando} className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium">No</button>
                <BotonAccion onClick={() => cancelarOC(true)} cargando={guardando} cargandoTexto="Cancelando..."
                  className="px-3 py-1.5 rounded-md bg-slate-700 text-white text-xs font-medium hover:bg-slate-800">
                  Sí, cancelar la OC
                </BotonAccion>
              </div>
            </div>
          )}
          {confirmarEliminar && (
            <div className="border border-red-200 bg-red-50 rounded-md p-3 flex items-center justify-between gap-3">
              <p className="text-sm text-red-800">Esta orden de compra y su historial se borrarán definitivamente.</p>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => setConfirmarEliminar(false)} disabled={guardando} className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium">Cancelar</button>
                <BotonAccion onClick={eliminar} cargando={guardando} cargandoTexto="Eliminando..."
                  className="px-3 py-1.5 rounded-md bg-red-700 text-white text-xs font-medium hover:bg-red-800">
                  Eliminar definitivamente
                </BotonAccion>
              </div>
            </div>
          )}

          {solapa === "datos" && <AbrirTodos pasos={pasos} total={4} />}
          {solapa === "datos" && fijo ? (
            // La jefa ve la ficha: solo cambia la prioridad.
            <>
              <Paso {...paso(1)} titulo="La resolución">
                <DatoFicha label="N° de expediente" valor={f.exp} mono />
                <DatoFicha label="N° de resolución" valor={f.numeroResol} />
                <DatoFicha label="Fecha de la resolución" valor={fecha(f.fechaResol)} />
                <DatoFicha label="Autoriza" valor={f.autoriza} />
                {(f.ampliacionOC || f.prorrogaOC) && <DatoFicha label={f.ampliacionOC ? "Ampliación de la OC" : "Prórroga de la OC"} valor={f.ampliacionOC || f.prorrogaOC} />}
                <DatoFicha label="Vence el art. 44" valor={esDeFuerza(f) ? "No lleva" : f.vtoArt44} />
                <DatoFicha label="Vence la OC" valor={esDeFuerza(f) ? "No vence" : fecha(f.vencimientoOC)} />
              </Paso>
              <Paso {...paso(2)} titulo="Qué se contrata">
                <DatoFicha label="Organismo" valor={f.organismo} />
                <DatoFicha label="Objeto" valor={f.objeto} />
                <DatoFicha label="Provisión o servicio" valor={f.tipo} />
                <DatoFicha label="Plazo de ejecución" valor={f.plazoEjecucion} />
                {f.inicioServicio && <DatoFicha label="Inicio del servicio" valor={f.inicioServicio} />}
              </Paso>
              <Paso {...paso(3)} titulo="La orden de compra">
                <DatoFicha label="N° de OC" valor={f.numeroOC} />
                <DatoFicha label="Proveedor" valor={f.proveedor} />
                <DatoFicha label="Código de proveedor" valor={f.codigoProveedor || "-"} />
                <DatoFicha label="Monto de la resolución" valor={f.montoResolucion} />
                <DatoFicha label="Monto para la OC" valor={(f.seAjusta ? f.montoAjustado : f.montoResolucion) || "-"} />
                <DatoFicha label="Ingresó a OC" valor={fecha(f.ingresoOC)} />
                <DatoFicha label="Agente asignado" valor={f.agente || "Sin asignar"} />
                <Campo pregunta="¿Es prioritaria?">
                  <SiNo valor={!!f.prioritario} onChange={v => set("prioritario", v)} si="Sí, prioritaria" no="No" />
                </Campo>
              </Paso>
              <Paso {...paso(4)} titulo="Seguimiento · lo carga Órdenes de Compra" avance={<AvanceCircuito f={f} />}>
                <DatoFicha label="Notificación del art. 44" valor={esDeFuerza(f) ? "No lleva" : f.notificacion44} />
                <DatoFicha label="CBU" valor={cbuCargado(f) ? "Cargado" : f.cbu || "No cargado"} />
                <DatoFicha label="Contabilidad" valor={f.contabilidad} />
                <DatoFicha label="Controlada" valor={f.controladaFecha ? fecha(f.controladaFecha) + (f.controladaPor ? " · " + f.controladaPor : "") : f.controlada} />
                <DatoFicha label="Firma" valor={f.firmaFecha ? fecha(f.firmaFecha) + " · " + (f.firmaOtra ? f.firmaPor || "otra persona" : "Sol") : f.firmaSol} />
                <DatoFicha label="OC notificada" valor={f.notificada} />
                <DatoFicha label="Pase" valor={f.pase} />
                <DatoFicha label="Lo tiene" valor={f.quienLoTiene} />
                <DatoFicha label="Estado" valor={f.estado} />
                {f.informe && <DatoFicha label="Informe" valor={f.informe} />}
                {f.fechaPublicacion && <DatoFicha label="Fecha de publicación" valor={f.fechaPublicacion} />}
                <BotonImprimirFicha onClick={imprimir} />
              </Paso>
            </>
          ) : solapa === "datos" ? (
            <>
              <p className="text-sm text-slate-600">Completá lo que sepas; lo demás se puede cargar después. Lo único obligatorio es el <b>N° de expediente</b> y el <b>objeto</b>. Tocá cada paso para abrirlo.</p>
              {/* A la vista (no dentro de un paso cerrado): agregar un proveedor que faltó. */}
              {inicial && !esJefa && onProveedorAgregado && (
                <AgregarProveedorOC base={inicial} ordenes={ordenes || []} valor={proveedorNuevo} onChange={v => { setProveedorNuevo(v); setError(""); }} />
              )}

              <Paso {...paso(1)} titulo="La resolución">
                <Campo pregunta="N° de expediente (obligatorio)">
                  <Entrada valor={f.exp} onChange={v => set("exp", v)} ejemplo="13-05999/2025" mono />
                </Campo>
                <Campo pregunta="N° de resolución">
                  <Entrada valor={f.numeroResol} onChange={v => set("numeroResol", v)} ejemplo="4369/25" />
                </Campo>
                <Campo pregunta="¿Qué día salió la resolución?" ayuda="Con esta fecha se calculan solos los vencimientos.">
                  <ElegirDia valor={f.fechaResol} onChange={v => set("fechaResol", v)} />
                </Campo>
                <Campo pregunta="¿Quién autoriza?">
                  <ElegirDeLista opciones={["AG", "CM"]} valor={f.autoriza} onChange={v => set("autoriza", v)} />
                </Campo>
                <Campo pregunta="¿Es una ampliación o una prórroga de otra orden de compra?" ancho>
                  <ElegirAmpliacion f={f} set={set} />
                </Campo>
                <Campo pregunta="Vencimientos" ancho>
                  <Vencimientos f={f} set={set} aviso={avisoVencimientos} onRecalcular={recalcularVencimientos} onCambiarArt44={cambiarArt44} />
                </Campo>
              </Paso>

              <Paso {...paso(2)} titulo="Qué se contrata">
                <Campo pregunta="Organismo" ancho>
                  <Entrada valor={f.organismo} onChange={v => set("organismo", v)} ejemplo="CAMARA FEDERAL DE SAN MARTIN" />
                </Campo>
                <Campo pregunta="¿Qué se contrata? (objeto, obligatorio)" ancho>
                  <Entrada valor={f.objeto} onChange={v => set("objeto", v)} ejemplo="LIMPIEZA o MANT. AIRE ACONDICIONADO" />
                </Campo>
                <Campo pregunta="¿Es una provisión o un servicio?">
                  <ElegirDeLista opciones={TIPOS_ORDEN_COMPRA} valor={f.tipo} onChange={v => set("tipo", v)} />
                </Campo>
                <Campo pregunta="Plazo de ejecución">
                  <Entrada valor={f.plazoEjecucion} onChange={v => set("plazoEjecucion", v)} ejemplo="30 DH o MARZO X 12 MESES" />
                </Campo>
                {(/SERVICIO/i.test(f.tipo) || f.inicioServicio) && (
                  <Campo pregunta="¿Cuándo empieza el servicio?">
                    <ElegirDiaTexto valor={f.inicioServicio} onChange={v => set("inicioServicio", v)} />
                  </Campo>
                )}
              </Paso>

              <Paso {...paso(3)} titulo={inicial ? "La orden de compra" : "Las órdenes de compra"}>
                {inicial ? (
                  <>
                    <Campo pregunta="N° de orden de compra">
                      <Entrada valor={f.numeroOC} onChange={v => set("numeroOC", v)} ejemplo="146" />
                    </Campo>
                    <Campo pregunta="Proveedor">
                      <Entrada valor={f.proveedor} onChange={v => set("proveedor", v)} ejemplo="LIMPRO SAS" />
                    </Campo>
                    <Campo pregunta="Código de proveedor">
                      <Entrada valor={f.codigoProveedor} onChange={v => set("codigoProveedor", v)} ejemplo="12345" />
                    </Campo>
                    <Campo pregunta="Monto de la resolución">
                      <Entrada valor={f.montoResolucion} onChange={v => set("montoResolucion", v)} ejemplo="$ 49.355.142,75" />
                    </Campo>
                    <Campo pregunta="¿El monto cambió para la orden de compra?">
                      <SiNo valor={!!f.seAjusta} si="Sí, se ajustó" no="No, es el mismo"
                        onChange={v => setF(prev => ({ ...prev, seAjusta: v, montoAjustado: v ? prev.montoAjustado : "" }))} />
                      {f.seAjusta && <div className="mt-2"><Entrada valor={f.montoAjustado} onChange={v => set("montoAjustado", v)} ejemplo="$ 51.000.000,00" /></div>}
                    </Campo>
                  </>
                ) : (
                  <Campo pregunta="Proveedores del expediente" ayuda="Si el expediente tiene varios proveedores, agregalos acá: cada uno lleva su N° de OC y queda en su propia fila." ancho>
                    <ProveedoresOC proveedores={f.proveedores} onChange={v => set("proveedores", v)} />
                  </Campo>
                )}
                <Campo pregunta="¿Qué día ingresó a Órdenes de Compra?">
                  {inicial ? <ElegirDia valor={f.ingresoOC} onChange={v => set("ingresoOC", v)} />
                    : <p className="text-base text-slate-800 py-2">Hoy, {fecha(f.ingresoOC)} <span className="text-sm text-slate-500">(se pone solo)</span></p>}
                </Campo>
                <Campo pregunta="¿A quién se le asigna?">
                  {esJefa ? <p className="text-base text-slate-800 py-2">{f.agente || "Sin asignar"} <span className="text-sm text-slate-500">(lo asigna Órdenes de Compra)</span></p>
                    : <ElegirDeLista opciones={AGENTES_ORDENES_COMPRA} valor={f.agente} onChange={v => set("agente", v)} vacio="Sin asignar" />}
                </Campo>
                {esJefa && (
                  <Campo pregunta="¿Es prioritaria?">
                    <SiNo valor={!!f.prioritario} onChange={v => set("prioritario", v)} si="Sí, prioritaria" no="No" />
                  </Campo>
                )}
              </Paso>

              <Paso {...paso(4)} titulo="Seguimiento" avance={<AvanceCircuito f={f} />}>
                <Campo pregunta="¿Qué día se notificó el art. 44?" ancho>
                  {esDeFuerza(f) ? <p className="text-base text-slate-800 py-2">No lleva: es de una fuerza de seguridad.</p>
                    : <ElegirDiaTexto valor={f.notificacion44} onChange={v => set("notificacion44", v)} extras={[{ etiqueta: "No lleva", valor: "NO LLEVA" }]} />}
                </Campo>
                {inicial && (
                  <Campo pregunta="¿Está cargado el CBU?" ancho>
                    <ElegirCBU valor={f.cbu} onChange={v => set("cbu", v)} />
                  </Campo>
                )}
                <Campo pregunta="¿Qué día fue a Contabilidad?" ancho>
                  <ElegirDiaTexto valor={f.contabilidad} onChange={v => set("contabilidad", v)} />
                </Campo>
                <div className="md:col-span-2 grid lg:grid-cols-2 gap-4">
                  <TarjetaControl f={f} onCambio={setControlYFirma} />
                  <TarjetaFirma f={f} onCambio={setControlYFirma} />
                </div>
                <Campo pregunta="¿Qué día se notificó la orden de compra?" ancho>
                  <ElegirDiaTexto valor={f.notificada} onChange={v => set("notificada", v)} />
                </Campo>
                <Campo pregunta="¿A dónde pasó el expediente?" ancho>
                  <ElegirDeLista opciones={PASES_ORDEN_COMPRA} valor={f.pase} onChange={v => set("pase", v)} otro="Otro lugar" vacio="Todavía no" />
                </Campo>
                <Campo pregunta="¿Quién lo tiene?" ancho>
                  <ElegirDeLista opciones={QUIEN_LO_TIENE_OC} valor={f.quienLoTiene} onChange={v => set("quienLoTiene", v)} otro="Otra persona" vacio="Sin definir" />
                </Campo>
                <Campo pregunta="¿Cómo está la orden?" ancho>
                  <ElegirDeLista opciones={ESTADOS_ORDEN_COMPRA} valor={f.estado} onChange={v => set("estado", v)} otro="Otro" />
                </Campo>
                <Campo pregunta="Fecha de publicación" ancho>
                  <ElegirDiaTexto valor={f.fechaPublicacion} onChange={v => set("fechaPublicacion", v)} />
                </Campo>
                <Campo pregunta="Informe (si hace falta)" ayuda="Al guardar, lo que escribas queda anotado en Observaciones e historial." ancho>
                  <textarea value={f.informe || ""} onChange={e => set("informe", e.target.value)} rows={2} className={CLASE_ENTRADA + " resize-y"} />
                </Campo>
                <BotonImprimirFicha onClick={imprimir} />
              </Paso>
            </>
          ) : (
            <>
              <section className="space-y-2">
                <Pregunta>{inicial ? "¿Querés dejar una observación?" : "Observaciones"}</Pregunta>
                <textarea value={f.observaciones} onChange={e => set("observaciones", e.target.value)} rows={4}
                  placeholder="Escribí acá. Al guardar, queda anotada con la fecha y tu nombre."
                  className={CLASE_ENTRADA + " resize-y"} />
              </section>

              {inicial && (
                <section className="space-y-3">
                  <h3 className="text-base font-semibold text-slate-900">Lo que pasó con esta orden ({historial.length})</h3>
                  {historial.length === 0 ? (
                    <p className="text-sm text-slate-500">Todavía no hay nada anotado.</p>
                  ) : (
                    <ol className="relative border-l border-slate-200 ml-1.5 space-y-4">
                      {historial.map(m => {
                        // Observaciones e informes se leen como texto, no como "antes → después".
                        const esObs = m.campo === "Observaciones" || m.campo === "Informe";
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

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-end gap-2">
          {error && <p className="mr-auto text-sm font-medium text-red-700">{error}</p>}
          <button onClick={onCerrar} disabled={guardando} className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50">
            {fijo ? "Cerrar" : "Cancelar sin guardar"}
          </button>
          <BotonAccion onClick={guardar} cargando={guardando}
            className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50">
            {proveedorNuevo ? (infoNuevo?.ocupada ? "Agregar y correr las OC siguientes" : "Agregar proveedor")
              : inicial ? "Guardar cambios" : f.proveedores.length > 1 ? "Guardar las " + f.proveedores.length + " órdenes de compra" : "Guardar la orden de compra"}
          </BotonAccion>
        </div>
      </div>
    </div>
  );
}

// Cuántas órdenes en trámite tiene cada agente. Tocar uno filtra.
function ResumenAgentes({ lista, onElegir }) {
  const enTramite = lista.filter(e => !estaCerrada(e));
  const agentes = [...new Set([...AGENTES_ORDENES_COMPRA, ...enTramite.map(e => e.agente).filter(Boolean)])];
  const cuenta = a => enTramite.filter(e => e.agente === a).length;
  const sinAsignar = enTramite.filter(e => !String(e.agente || "").trim()).length;
  const vencidas = enTramite.filter(e => (diasParaVencerOC(e) ?? 0) < 0).length;
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2 text-sm text-slate-700">
        <Users size={15} className="text-slate-400" />
        <span>En trámite:</span>
        <span className="font-semibold text-slate-900 tabular-nums">{enTramite.length}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {agentes.map(a => (
          <button key={a} type="button" onClick={() => onElegir(a)} title={"Ver las de " + a}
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
      {vencidas > 0 && (
        <span className="ml-auto text-[11px] font-medium px-2 py-1 rounded-md border border-red-200 bg-red-50 text-red-700">
          {vencidas} vencida{vencidas !== 1 ? "s" : ""} sin completar
        </span>
      )}
    </div>
  );
}

// Solapas del panel: qué órdenes muestra cada una (el Inicio de la jefa
// cuenta con las mismas) y, si no es el de siempre, en qué orden.
export const SOLAPAS = [
  { id: "general", etiqueta: "General", incluye: () => true, orden: compararPorNumeroOC },
  { id: "escritorio", etiqueta: "En trámite", incluye: e => !estaCerrada(e) },
  { id: "porVencer", etiqueta: "Vencidas, por vencer y pendientes", incluye: pendienteDeVencimientoOC },
  { id: "prioritarios", etiqueta: "Prioritarias", incluye: e => !estaCerrada(e) && esPrioritariaOC(e) },
  { id: "completas", etiqueta: "Completas", incluye: esTerminadaOC },
  { id: "canceladas", etiqueta: "Canceladas", incluye: esCancelada },
  // Para que el departamento asigne lo pendiente.
  { id: "sinAsignar", etiqueta: "Sin asignar", incluye: e => !estaCerrada(e) && !String(e.agente || "").trim() },
];

function exportarExcel(filas, solapa) {
  const datos = [
    ["EXP", "AMPLIACION OC", "PRORROGA O/C N°", "AGENTE", "FECHA RESOL", "INGRESO A OC", "VTO. ART 44", "VENCIMIENTO OC",
      "ORGANISMO", "OBJETO", "PLAZO DE EJECUCION", "PROV/SERVICIO", "AG", "N° RESOL", "OC", "PROVEEDOR", "COD. PROVEEDOR", "MONTO POR RESOLUCION",
      "TOTAL CON ULTIMO AJUSTE PARA O/C", "FECHA 44/NOTIF.", "CBU", "INFORME", "CONTABILIDAD", "O/C CONTROLADA POR Y FECHA",
      "A LA FIRMA DE SOL FECHA", "FECHA DE O/C NOTIFICADA", "ITEM PENDIENTE", "PASE", "LO TIENE", "ESTADO", "INICIO SERVICIO",
      "OBSERVACIONES", "FECHA DE PUBLICACION", "ETAPA", "DIAS EN OC", "PRIORITARIA"],
    ...filas.map(e => [
      e.exp, e.ampliacionOC || "", e.prorrogaOC || "", e.agente || "", e.fechaResol ? fecha(e.fechaResol) : "", e.ingresoOC ? fecha(e.ingresoOC) : "",
      esFuerzaSeguridad(e) ? "NO LLEVA" : e.vtoArt44 || "", esFuerzaSeguridad(e) ? "NO VENCE" : e.vencimientoOC ? fecha(e.vencimientoOC) : "", e.organismo || "", e.objeto, e.plazoEjecucion || "", e.tipo || "",
      e.autoriza || "", e.numeroResol || "", e.numeroOC || "", e.proveedor || "", e.codigoProveedor || "", e.montoResolucion || "", e.montoAjustado || "",
      e.notificacion44 || "", e.cbu || "", e.informe || "", e.contabilidad || "", e.controlada || "", e.firmaSol || "", e.notificada || "",
      e.itemPendiente || "", e.pase || "", e.quienLoTiene || "", e.estado || "", e.inicioServicio || "", e.observaciones || "", e.fechaPublicacion || "",
      avanceOC(e).etapa, diasEnOC(e) ?? "", e.enPlanObras ? "SI (PLAN DE OBRAS)" : e.prioritario ? "SI" : "",
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(datos);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ordenes de compra");
  XLSX.writeFile(wb, "ordenes-compra-" + (solapa === "general" ? "" : solapa + "-") + hoyLocalISO() + ".xlsx");
}

// Informe con todas las órdenes (sin los filtros de la tabla): el listado,
// las pendientes con lo que les falta y los datos a revisar.
function exportarInforme(ordenes) {
  const hoy = hoyLocalISO();
  const wb = XLSX.utils.book_new();
  for (const { nombre, anchos, filas } of informeOrdenesCompra(ordenes, hoy)) {
    const ws = XLSX.utils.aoa_to_sheet(filas);
    ws["!cols"] = anchos.map(wch => ({ wch }));
    ws["!autofilter"] = { ref: ws["!ref"] };
    XLSX.utils.book_append_sheet(wb, ws, nombre);
  }
  XLSX.writeFile(wb, "Informe Ordenes de Compra " + hoy + ".xlsx");
}

// Sistema del Departamento de Órdenes de Compra: sus dos planillas, las
// órdenes de compra y los expedientes que solo llevan la notificación del
// art. 44. La jefa de la Subdirección también lo usa. Las dos quedan
// montadas para no perder filtros ni página al cambiar.
export default function PanelOrdenesCompra(props) {
  const [hoja, setHoja] = useState("ordenes");
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
        {[["ordenes", "Órdenes de compra"], ["notificaciones", "Notificaciones art. 44 (sin OC)"]].map(([id, etiqueta]) => (
          <button key={id} type="button" onClick={() => setHoja(id)}
            className={"px-3 py-1.5 rounded-md text-xs font-medium transition-colors " + (hoja === id ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900")}>
            {etiqueta}
          </button>
        ))}
      </div>
      <div className={hoja === "ordenes" ? "" : "hidden"}><PanelOrdenes {...props} /></div>
      <div className={hoja === "notificaciones" ? "" : "hidden"}><PanelNotificaciones44 sesion={props.sesion} mostrarToast={props.mostrarToast} /></div>
    </div>
  );
}

// La planilla de seguimiento de las órdenes de compra.
function PanelOrdenes({ sesion, mostrarToast, solapaInicial }) {
  // La jefa de la Subdirección marca prioridades (la asignación la hace el departamento).
  const esJefa = sesion.email === EMAIL_JEFA_SUBDIRECCION;
  const [ordenes, setOrdenes] = useState(null);
  const [f, setF] = useState(filtroVacio);
  const [solapa, setSolapa] = useState(solapaInicial || "general");
  const [form, setForm] = useState(null); // null | "nuevo" | id de la orden
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(OPCIONES_POR_PAGINA[0]);
  // Cambiar un filtro o la solapa vuelve a la primera página.
  function set(campo, valor) { setF(prev => ({ ...prev, [campo]: valor })); setPagina(0); }
  const hayFiltros = Object.entries(f).some(([k, v]) => v !== filtroVacio()[k]);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const res = await fetch("/api/ordenes-compra");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Error del servidor (" + res.status + "). Probá recargar la página.");
        if (activo) setOrdenes(data.expedientes || []);
      } catch (err) {
        if (activo) { setOrdenes([]); mostrarToast(err.message || "No se pudieron cargar las órdenes de compra"); }
      }
    })();
    return () => { activo = false; };
    // Solo al montar: mostrarToast del Dashboard cambia en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lista = ordenes || [];
  const opciones = useMemo(() => {
    const de = (valores, base) => [...new Set([...base, ...valores.filter(Boolean)])].sort((a, b) => a.localeCompare(b));
    return {
      tipo: de(lista.map(e => e.tipo), TIPOS_ORDEN_COMPRA),
      agente: de(lista.map(e => e.agente), AGENTES_ORDENES_COMPRA),
      quien: [...QUIEN_LO_TIENE_OC, ...[...new Set(lista.map(e => e.quienLoTiene).filter(x => x && !QUIEN_LO_TIENE_OC.includes(x)))].sort()],
    };
  }, [lista]);

  const solapas = SOLAPAS.filter(s => !s.soloJefa || esJefa);
  const deSolapa = SOLAPAS.find(s => s.id === solapa);
  const deLaSolapa = useMemo(() => lista.filter(deSolapa.incluye), [lista, deSolapa]);
  const filas = useMemo(() => deLaSolapa.filter(e => {
    if (f.exp && !norm(e.exp + " " + (e.numeroOC || "")).includes(norm(expParaBuscar(f.exp)))) return false;
    if (f.texto && !norm([e.objeto, e.organismo, e.proveedor, e.codigoProveedor, e.observaciones].join(" ")).includes(norm(f.texto))) return false;
    if (f.tipo && e.tipo !== f.tipo) return false;
    if (f.agente && e.agente !== f.agente) return false;
    if (f.quien && e.quienLoTiene !== f.quien) return false;
    return true;
  }).sort(deSolapa.orden || compararOrdenesCompra), [deLaSolapa, deSolapa, f]);

  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const filasPagina = filas.slice(paginaActual * porPagina, (paginaActual + 1) * porPagina);

  const seleccionada = form && form !== "nuevo" ? lista.find(e => e.id === form) : null;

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
      ? await enviar("/api/ordenes-compra/" + seleccionada.id, "PUT", datos)
      : await enviar("/api/ordenes-compra", "POST", datos);
    if (data.error) return data;
    setOrdenes(prev => seleccionada ? prev.map(e => (e.id === data.expediente.id ? data.expediente : e)) : [...prev, ...data.expedientes]);
    setForm(null);
    // Un informe nuevo queda en el historial: se avisa.
    const informeNuevo = String(datos.informe || "").trim() && String(datos.informe || "").trim() !== String(seleccionada?.informe || "").trim();
    mostrarToast(informeNuevo ? "Se cargó lo informado en el historial y el circuito"
      : seleccionada ? "Orden de compra actualizada"
      : data.expedientes.length > 1 ? "Se cargaron " + data.expedientes.length + " órdenes de compra" : "Orden de compra cargada");
  }

  // Proveedor agregado a un expediente desde su ficha: la OC nueva y las
  // que se corrieron +1.
  function proveedorAgregado(data) {
    const porId = new Map((data.corridas || []).map(x => [x.id, x]));
    setOrdenes(prev => [...prev.map(x => porId.get(x.id) || x), data.expediente]);
    setForm(null);
    const n = data.corridas?.length || 0;
    mostrarToast("Se agregó la OC " + (data.expediente.numeroOC ? "N° " + data.expediente.numeroOC + " " : "") + "de " + data.expediente.proveedor
      + (n ? " · se corrieron " + n + " OC" : ""));
  }

  // Cambio rápido desde la tabla: estado, pase o asignación (el
  // departamento), prioridad (la jefa). Se muestra al instante; si el
  // servidor lo rechaza, se vuelve atrás.
  async function cambiarRapido(e, cambios) {
    const anteriores = Object.fromEntries(Object.keys(cambios).map(k => [k, e[k]]));
    setOrdenes(prev => prev.map(x => (x.id === e.id ? { ...x, ...cambios } : x)));
    const data = await enviar("/api/ordenes-compra/" + e.id, "PATCH", cambios);
    if (data.error) {
      setOrdenes(prev => prev.map(x => (x.id === e.id ? { ...x, ...anteriores } : x)));
      mostrarToast(data.error);
      return;
    }
    setOrdenes(prev => prev.map(x => (x.id === data.expediente.id ? data.expediente : x)));
    const [campo, valor] = Object.entries(cambios)[0];
    const nombre = "OC " + (e.numeroOC || e.exp);
    mostrarToast(campo === "prioritario"
      ? (valor ? nombre + " marcada como prioritaria" : nombre + " ya no es prioritaria")
      : campo === "agente"
        ? nombre + " asignada a " + (valor || "nadie")
        : nombre + ": " + ETIQUETA_CAMPO[campo] + " → " + (valor || "sin definir"));
  }

  // Cancelar (o reactivar) la OC abierta: es su estado, queda en el historial.
  async function cancelar(valor) {
    const e = seleccionada;
    const data = await enviar("/api/ordenes-compra/" + e.id, "PATCH", { estado: valor ? ESTADO_CANCELADA : "EN TRAMITE" });
    if (data.error) { mostrarToast(data.error); return; }
    setOrdenes(prev => prev.map(x => (x.id === data.expediente.id ? data.expediente : x)));
    setForm(null);
    mostrarToast("OC " + (e.numeroOC || e.exp) + (valor ? " cancelada" : " reactivada: vuelve a estar en trámite"));
  }

  async function eliminar() {
    const data = await enviar("/api/ordenes-compra/" + seleccionada.id, "DELETE");
    if (data.error) { mostrarToast(data.error); return; }
    setOrdenes(prev => prev.filter(e => e.id !== seleccionada.id));
    setForm(null);
    mostrarToast("Orden de compra eliminada");
  }

  if (ordenes === null) {
    return <div className="py-16 text-center text-sm text-slate-500">Cargando órdenes de compra...</div>;
  }

  // Para la jefa, pase y estado son texto: la celda abre la ficha.
  const celdaRapida = esJefa ? undefined : ev => ev.stopPropagation();
  const txt = k => e => <span className="line-clamp-2" title={e[k] || ""}>{e[k] || "-"}</span>;
  // Columnas del cuadro (el resto de los datos, en la ficha y en el Excel).
  // `filtro`: el control de la segunda fila del encabezado.
  const columnas = [
    { titulo: "Exp.", ancho: "min-w-[150px]", fija: true,
      filtro: <input value={f.exp} onChange={e => set("exp", e.target.value)} placeholder="Exp. u OC" className={CLASE_INPUT} />,
      celda: e => (
        <>
          <span className="font-mono font-semibold text-slate-900 max-w-[150px] whitespace-normal break-words" title={e.exp}>{e.exp}</span>
          <EtiquetasPrioridad expediente={e} />
          {esCancelada(e) && <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-600 text-white uppercase tracking-wide"><Ban size={10} /> Cancelada</span>}
        </>
      ) },
    { titulo: "N° OC", ancho: "min-w-[60px]", fondo: " bg-blue-950 text-white", celda: e => <span className="font-semibold tabular-nums">{e.numeroOC || "-"}</span> },
    { titulo: "Agente", ancho: "min-w-[100px]",
      filtro: <FiltroColumna valor={f.agente} etiqueta="Todos" opciones={opciones.agente} onChange={v => set("agente", v)} />,
      alTocar: celdaRapida,
      celda: e => (esJefa ? (e.agente || "-") : (
        <SelectRapido valor={e.agente} opciones={AGENTES_ORDENES_COMPRA} vacio="Sin asignar" onChange={v => cambiarRapido(e, { agente: v })} className="min-w-[110px]" />
      )) },
    { titulo: "Fecha de ingreso", ancho: "min-w-[90px] whitespace-nowrap", celda: e => fecha(e.ingresoOC) },
    { titulo: "Días en el sector", ancho: "min-w-[80px]", celda: e => {
      const dias = diasEnOC(e);
      return dias == null ? "-" : (
        <span className={"inline-block whitespace-nowrap text-[11px] font-medium px-1.5 py-0.5 rounded border " + ALERTA_ESTILO[alertaDias(dias)]}>{dias} día{dias !== 1 ? "s" : ""}</span>
      );
    } },
    { titulo: "Vto. art. 44", ancho: "min-w-[90px]", celda: e => (esFuerzaSeguridad(e) ? <span className="text-slate-400">No lleva</span> : (
      <>
        {txt("vtoArt44")(e)}
        {fechasQueFaltan(e).notificacion44 && <span className={"mt-0.5 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap " + ALERTA_ESTILO.amarillo}>sin notificar</span>}
      </>
    )) },
    { titulo: "Vto. OC", ancho: "min-w-[110px]", celda: e => <Vencimiento e={e} /> },
    { titulo: "Prov./Servicio", ancho: "min-w-[110px]",
      filtro: <FiltroColumna valor={f.tipo} etiqueta="Todos" opciones={opciones.tipo} onChange={v => set("tipo", v)} />,
      celda: txt("tipo") },
    { titulo: "Organismo", ancho: "min-w-[180px] max-w-[240px]",
      filtro: <input value={f.texto} onChange={e => set("texto", e.target.value)} placeholder="Organismo, objeto, proveedor" className={CLASE_INPUT} />,
      celda: txt("organismo") },
    { titulo: "Lo tiene", ancho: "min-w-[150px]", alTocar: ev => ev.stopPropagation(),
      filtro: <FiltroColumna valor={f.quien} etiqueta="Todos" opciones={opciones.quien} onChange={v => set("quien", v)} />,
      celda: e => <SelectRapido valor={e.quienLoTiene} opciones={QUIEN_LO_TIENE_OC} vacio="Sin definir" onChange={v => cambiarRapido(e, { quienLoTiene: v })} className="max-w-[170px]" /> },
  ];
  // La primera columna queda fija al desplazar la tabla a los costados.
  const fija = c => (c.fija ? " sticky left-0 z-10 bg-white group-hover:bg-slate-50 border-r border-slate-100" : "");
  const claseTh = c => fija(c).replace("group-hover:bg-slate-50", "").replace("bg-white", "bg-slate-50") + (c.fondo || "");
  // Columnas con `grupo` (Monto): un título común arriba y el suyo debajo.
  const enGrupo = c => columnas.filter(o => o.grupo === c.grupo).length;
  const abreGrupo = (c, i) => c.grupo && columnas[i - 1]?.grupo !== c.grupo;

  return (
    <div className="space-y-4">
    <ResumenAgentes lista={lista} onElegir={a => { setSolapa("escritorio"); setF({ ...filtroVacio(), agente: a }); setPagina(0); }} />
    <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
      {solapas.map(s => (
        <button key={s.id} type="button" onClick={() => { setSolapa(s.id); setPagina(0); }}
          className={"px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1.5 whitespace-nowrap " +
            (solapa === s.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
          {s.etiqueta}
          <span className={"text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums " +
            (s.id === "porVencer" && lista.some(s.incluye) ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600")}>
            {lista.filter(s.incluye).length}
          </span>
        </button>
      ))}
    </div>
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/60">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{SOLAPAS.find(s => s.id === solapa).etiqueta}</h3>
          <span className="text-[11px] text-slate-500">{filas.length} de {deLaSolapa.length} orden{deLaSolapa.length !== 1 ? "es" : ""} de compra</span>
        </div>
        <div className="flex items-center gap-3">
          {hayFiltros && (
            <button type="button" onClick={() => { setF(filtroVacio()); setPagina(0); }} className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900">
              <X size={12} /> Limpiar filtros
            </button>
          )}
          <button type="button" onClick={() => exportarInforme(lista)} disabled={!lista.length} title="Excel con todas las órdenes, las pendientes con lo que les falta y los datos a revisar (no usa los filtros)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 disabled:opacity-40">
            <FileSpreadsheet size={14} /> Informe
          </button>
          <button type="button" onClick={() => exportarExcel(filas, solapa)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50">
            <Download size={14} /> Exportar a Excel
          </button>
          <button type="button" onClick={() => setForm("nuevo")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800">
            <Plus size={14} /> Cargar orden de compra
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left bg-slate-50 text-[11px] font-medium text-slate-500 uppercase tracking-wide align-bottom">
              {columnas.map((c, i) => (c.grupo
                ? abreGrupo(c, i) && <th key={c.grupo} colSpan={enGrupo(c)} className="pt-2 px-3 text-center border-b border-slate-200">{c.grupo}</th>
                : <th key={c.titulo} rowSpan={2} className={"pt-2 px-3 " + c.ancho + claseTh(c)}>{c.titulo}</th>))}
            </tr>
            <tr className="text-left border-b border-slate-100 bg-slate-50 text-[11px] font-medium text-slate-500 uppercase tracking-wide align-bottom">
              {columnas.filter(c => c.grupo).map(c => <th key={c.titulo} className={"pt-1 px-3 " + c.ancho + claseTh(c)}>{c.titulo}</th>)}
            </tr>
            <tr className="text-left border-b border-slate-100 bg-slate-50">
              {columnas.map(c => <th key={c.titulo} className={"py-2 px-3 align-top" + claseTh(c)}>{c.filtro || null}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr><td colSpan={columnas.length} className="py-10 text-center text-sm text-slate-500">No hay órdenes de compra con esos filtros.</td></tr>
            ) : filasPagina.map(e => (
              <tr key={e.id} onClick={() => setForm(e.id)}
                className={"group border-b last:border-0 cursor-pointer align-top text-xs " + (esCancelada(e) ? "bg-slate-200 border-slate-300 text-slate-500 hover:bg-slate-300" : "border-slate-50 hover:bg-slate-50 text-slate-700")}>
                {columnas.map(c => (
                  <td key={c.titulo} onClick={c.alTocar} className={"py-2.5 px-3 " + c.ancho + (esCancelada(e)
                    ? fija(c).replace("bg-white group-hover:bg-slate-50", "bg-slate-200 group-hover:bg-slate-300") + (c.fondo ? " bg-slate-400 text-white" : "")
                    : fija(c) + (c.fondo || ""))}>{c.celda(e)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacion total={filas.length} pagina={paginaActual} porPagina={porPagina}
        onPagina={setPagina} onPorPagina={n => { setPorPagina(n); setPagina(0); }} />

      {form && (
        <FormularioOrdenCompra
          key={form}
          inicial={seleccionada}
          numeroNuevo={siguienteNumeroOC(lista)}
          esJefa={esJefa}
          ordenes={lista}
          onCerrar={() => setForm(null)}
          onGuardar={guardar}
          onEliminar={eliminar}
          onCancelar={cancelar}
          onProveedorAgregado={proveedorAgregado}
        />
      )}
    </div>
    </div>
  );
}
