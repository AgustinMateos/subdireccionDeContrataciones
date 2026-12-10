// Custodias de Policía (solapa Policía de Informática y Varios): los
// servicios de custodia de Prefectura Naval Argentina en juzgados y
// tribunales federales (planilla "Custodias Organizado"). Se puede
// importar desde el cliente y el servidor.

export const FUERZAS_CUSTODIA = { PNA: "Prefectura Naval Argentina" };
export const FUERZA_CUSTODIA = "PNA";
export const DESTINO_CUSTODIAS = "Juzgados y Tribunales Federales";
export const MODALIDADES_CUSTODIA = [
  "Custodia de edificio", "Custodia de persona", "Custodia de personas", "Custodia de edificio y persona",
  "Custodia de persona y traslado de valores", "Custodia personal y traslado de valores",
];

const texto = v => {
  const t = String(v ?? "").replace(/\r\n/g, "\n").trim();
  return t || null;
};

// Los datos de una custodia que llegan del formulario: texto recortado,
// vacíos en null, franjas sin las vacías (al menos una). Error si falta el
// beneficiario.
export function datosCustodia(body) {
  const franjas = (Array.isArray(body?.franjas) ? body.franjas : [])
    .map(f => ({ horario: texto(f?.horario) || "", modalidad: texto(f?.modalidad) || "" }))
    .filter(f => f.horario || f.modalidad);
  const datos = {
    beneficiario: texto(body?.beneficiario),
    domicilio: texto(body?.domicilio),
    responsable: texto(body?.responsable),
    franjas: franjas.length ? franjas : [{ horario: "", modalidad: "" }],
    personal: texto(body?.personal),
    notas: texto(body?.notas),
    fojas: texto(body?.fojas),
  };
  return datos;
}
export const faltaEnCustodia = d => (!d.beneficiario ? "Completá el beneficiario (juzgado o tribunal)" : null);

// El personal asignado como lista (uno por línea, sin viñetas).
export const personalDeCustodia = c => String(c?.personal || "").split("\n").map(x => x.replace(/^[•\-\s]+/, "").trim()).filter(Boolean);
