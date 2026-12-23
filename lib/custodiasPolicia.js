// Custodias de Policía (solapa Policía de Informática y Varios): los
// servicios de custodia de Prefectura Naval Argentina en juzgados y
// tribunales federales (planilla "Custodias Organizado"). Se puede
// importar desde el cliente y el servidor.

import { PERIODICIDADES_POLICIA, NOMBRES_MES } from "./constants";
import { diasServicioPorMes } from "./utils";
import { INHABILES_JUDICIALES } from "./diasHabiles";

// Fuerzas con custodias: cada una es una solapa, con su listado y su
// contrato anual.
export const FUERZAS_CUSTODIA = {
  PNA: { nombre: "Prefectura Naval Argentina", descripcion: "Servicios de custodia · Destino: Juzgados y Tribunales Federales" },
  PCABA: { nombre: "Policía de la Ciudad", descripcion: "Servicios de custodia de edificios prestados por la Policía Complementaria del Gobierno de la Ciudad de Buenos Aires" },
};
export const CLAVES_FUERZA_CUSTODIA = Object.keys(FUERZAS_CUSTODIA);
export const fuerzaCustodia = f => (CLAVES_FUERZA_CUSTODIA.includes(f) ? f : null);
export const MODALIDADES_CUSTODIA = [
  "Custodia de edificio", "Custodia de persona", "Custodia de personas", "Custodia de edificio y persona",
  "Custodia de persona y traslado de valores", "Custodia personal y traslado de valores",
  "Custodia interna del edificio y rondín", "Fiscalización de objetivos", "Prevención de incendios",
];

const texto = v => {
  const t = String(v ?? "").replace(/\r\n/g, "\n").trim();
  return t || null;
};

// Periodicidades de una franja: las del cotizador de policía adicional,
// menos la discontinua (acá siempre se cuentan días).
export const PERIODICIDADES_CUSTODIA = PERIODICIDADES_POLICIA.filter(p => p.key !== "discontinua");
const CLAVES_PERIODICIDAD = new Set(PERIODICIDADES_CUSTODIA.map(p => p.key));
export const ETIQUETA_PERIODICIDAD = Object.fromEntries(PERIODICIDADES_CUSTODIA.map(p => [p.key, p.label]));

const sinAcentos = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const esFinde = t => /sabado|domingos? y feriados|fines? de semana/.test(t) && !/lunes/.test(t);

// Periodicidad, módulos por día (1 módulo = 4 horas) y efectivos de una
// franja, deducidos del texto del horario: "(3 módulos)" manda; si no, las
// horas del rango ("13:30 a 21:30" = 2 módulos). Si el servicio tiene una
// franja de sábados, domingos y feriados, la de lunes a viernes es de días
// hábiles (los feriados ya van en la otra).
export function inferirFranja(f, franjas = []) {
  const t = sinAcentos(f?.horario);
  const conFinde = franjas.some(x => esFinde(sinAcentos(x?.horario)));
  let periodicidad = "todos";
  if (esFinde(t)) periodicidad = "finde_feriados";
  else if (/todo el ano|24 horas/.test(t) && !/lunes a viernes/.test(t)) periodicidad = "todos";
  else if (/lunes a viernes/.test(t)) periodicidad = /habiles/.test(t) || conFinde ? "lv_habiles" : "lv";
  let modulos = Number(t.match(/(\d+(?:[.,]5)?)\s*modulos?/)?.[1]?.replace(",", ".")) || 0;
  if (!modulos) {
    const h = t.match(/(\d{1,2})[:.](\d{2})\s*(?:a|-|hs? a)\s*(\d{1,2})[:.](\d{2})/);
    if (h) {
      const ini = Number(h[1]) * 60 + Number(h[2]);
      let fin = Number(h[3]) * 60 + Number(h[4]);
      if (fin <= ini) fin += 24 * 60;
      modulos = Math.max(0.5, Math.round((fin - ini) / 120) / 2);
    }
  }
  if (!modulos && /24 horas/.test(t)) modulos = 6;
  const efectivos = Number(t.match(/(\d+)\s*(?:suboficiales?|oficiales?|efectivos?|agentes?|bomberos?)/)?.[1]) || 1;
  return { periodicidad, modulos: modulos || 1, efectivos };
}

const numeroPositivo = v => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Las franjas con sus datos de módulos completos: lo cargado, y lo que
// falta (o no es válido) deducido del horario.
export function completarFranjas(lista) {
  const franjas = (Array.isArray(lista) ? lista : [])
    .map(f => ({ ...f, horario: texto(f?.horario) || "", modalidad: texto(f?.modalidad) || "" }))
    .filter(f => f.horario || f.modalidad);
  if (!franjas.length) return [{ horario: "", modalidad: "", periodicidad: "lv_habiles", modulos: 1, efectivos: 1 }];
  return franjas.map(f => {
    const inf = inferirFranja(f, franjas);
    return {
      horario: f.horario,
      modalidad: f.modalidad,
      periodicidad: CLAVES_PERIODICIDAD.has(f.periodicidad) ? f.periodicidad : inf.periodicidad,
      modulos: numeroPositivo(f.modulos) || inf.modulos,
      efectivos: Math.round(numeroPositivo(f.efectivos)) || inf.efectivos,
    };
  });
}

// ¿Le faltan a alguna franja los datos de módulos? (custodias cargadas
// antes del control de módulos).
export const faltanModulos = c => (Array.isArray(c?.franjas) ? c.franjas : []).some(f => f?.modulos == null || !f?.periodicidad || f?.efectivos == null);

// Los datos de una custodia que llegan del formulario: texto recortado,
// vacíos en null, franjas sin las vacías (al menos una) y con sus módulos.
export function datosCustodia(body) {
  return {
    beneficiario: texto(body?.beneficiario),
    grupo: texto(body?.grupo),
    domicilio: texto(body?.domicilio),
    responsable: texto(body?.responsable),
    franjas: completarFranjas(body?.franjas),
    personal: texto(body?.personal),
    notas: texto(body?.notas),
    fojas: texto(body?.fojas),
  };
}
export const faltaEnCustodia = d => (!d.beneficiario ? "Completá el beneficiario (juzgado o tribunal)" : null);

// El personal asignado como lista (uno por línea, sin viñetas).
export const personalDeCustodia = c => String(c?.personal || "").split("\n").map(x => x.replace(/^[•\-\s]+/, "").trim()).filter(Boolean);

// ---- Control de módulos del contrato anual ----

// Los meses del período del contrato: [{ mes: "2026-01", etiqueta }].
export function mesesDelContrato(desde, hasta) {
  if (!desde || !hasta || hasta < desde) return [];
  const meses = [];
  let a = Number(desde.slice(0, 4));
  let m = Number(desde.slice(5, 7));
  while (meses.length < 36) {
    const mes = a + "-" + String(m).padStart(2, "0");
    if (mes > hasta.slice(0, 7)) break;
    meses.push({ mes, etiqueta: NOMBRES_MES[m - 1].slice(0, 3) + " " + String(a).slice(2), nombre: NOMBRES_MES[m - 1] + " " + a });
    if (++m > 12) { m = 1; a++; }
  }
  return meses;
}

// Módulos de una custodia por mes en el período: por cada franja, días
// de servicio del mes × módulos por día × efectivos. { "2026-01": 248, ... }
export function modulosPorMesDeCustodia(c, desde, hasta, feriados) {
  const porMes = {};
  for (const f of completarFranjas(c?.franjas)) {
    for (const { mes, dias } of diasServicioPorMes(desde, hasta, f.periodicidad, feriados)) {
      porMes[mes] = (porMes[mes] || 0) + dias * f.modulos * f.efectivos;
    }
  }
  return porMes;
}

// Los inhábiles judiciales ("mm-dd") que el contrato computa como día hábil:
// solo los válidos, sin repetir y en orden de calendario.
export const judicialesComputados = lista =>
  [...INHABILES_JUDICIALES].sort().filter(d => Array.isArray(lista) && lista.includes(d));

// El contrato de un año tal como lo guarda la API: período, expediente, el
// valor del módulo de cada mes ({ "2026-01": 45000 }) y los inhábiles
// judiciales que se computan.
export function datosContrato(body) {
  const anio = Number(body?.anio);
  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) return { error: "Año inválido" };
  const fecha = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
  const desde = fecha(body?.desde) || anio + "-01-01";
  const hasta = fecha(body?.hasta) || anio + "-12-31";
  if (hasta < desde) return { error: "El fin del contrato es anterior al inicio" };
  const meses = new Set(mesesDelContrato(desde, hasta).map(m => m.mes));
  const valoresPorMes = {};
  for (const [mes, v] of Object.entries(body?.valoresPorMes || {})) {
    const n = Number(v);
    if (meses.has(mes) && Number.isFinite(n) && n > 0) valoresPorMes[mes] = n;
  }
  return { datos: { anio, desde, hasta, expediente: texto(body?.expediente), valoresPorMes, judicialesComputados: judicialesComputados(body?.judicialesComputados) } };
}
