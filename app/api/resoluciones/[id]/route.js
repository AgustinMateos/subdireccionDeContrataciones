import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CAMPOS_DE_RESOLUCIONES, EMAIL_JEFA_SUBDIRECCION, datosResolucion, pideMotivoResolucion, faltaDelDictamen, faltaDelEscrito, puedeAsignar, sinCamposDeResoluciones, soloCamposDeJefa } from "@/lib/resoluciones";
import { INCLUDE_RESOLUCION, avisarSiActivaRenovacion, errorDeAgente, avisarSiEsJefa, cambiosParaAuditoria, conAsignacion, marcarAsignado, conPlanObras, conPrestamo, conReingreso, conUltimoMovPorSector, registrosDeCambios, sesionResoluciones } from "@/lib/resolucionesServidor";
import { registrarAuditoria } from "@/lib/auditoria";

// Edición. Los cambios de sector actual, tipo de resolución, estado y
// estado general quedan en el historial; el último movimiento pasa a ser
// hoy si cambia el sector o si un finalizado vuelve a otro estado general
// (o lo que se cargue a mano).
export async function PUT(request, { params }) {
  const { id } = await params;
  const session = await sesionResoluciones();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const existente = await prisma.expedienteResolucion.findUnique({ where: { id } });
  if (!existente) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  // Si no es la jefa, la asignación (salvo en enero) y la prioridad quedan
  // como estaban.
  // La jefa no cambia tipo de resolución, estado, sector actual ni los
  // datos del expediente (solo agente y prioridad).
  // Si cambia el sector, el último movimiento pasa a ser hoy. La fecha de
  // ingreso al sector queda como se cargó (de ahí corre el semáforo), salvo
  // en un reingreso: un finalizado que vuelve a trámite, donde `reingreso`
  // dice si reingresó o fue un error de clic (ver conReingreso), o al
  // entrar a Resoluciones después de un préstamo que ya terminó (ver
  // conPrestamo).
  const body = await request.json();
  const { fechaIngreso, ...editables } = sinCamposDeResoluciones(soloCamposDeJefa(datosResolucion(body), session.user.email), session.user.email);
  // Al asignarle agente por primera vez: constancia de los días sin asignar.
  const datos = conAsignacion(existente, await conPrestamo(prisma, existente, conUltimoMovPorSector(existente, await conReingreso(prisma, existente, editables, body.reingreso))));
  if (("exp" in datos && !datos.exp) || ("objeto" in datos && !datos.objeto)) {
    return NextResponse.json({ error: "Completá N° de expediente y objeto" }, { status: 400 });
  }
  if (faltaDelDictamen(datos)) return NextResponse.json({ error: faltaDelDictamen(datos) }, { status: 400 });
  if (faltaDelEscrito(datos)) return NextResponse.json({ error: faltaDelEscrito(datos) }, { status: 400 });
  const errorAgente = await errorDeAgente(prisma, datos, existente.agente);
  if (errorAgente) return NextResponse.json({ error: errorAgente }, { status: 400 });
  const cambios = registrosDeCambios(existente, datos, session.user.name);
  const expediente = await prisma.expedienteResolucion.update({
    where: { id },
    data: { ...datos, movimientos: cambios.length ? { create: cambios } : undefined },
    include: INCLUDE_RESOLUCION,
  });
  await avisarSiEsJefa(prisma, session, existente, datos, expediente);
  await avisarSiActivaRenovacion(prisma, session, existente, expediente);
  await marcarAsignado(prisma, expediente);
  await auditarCambios(session, "edicion", existente, datos, expediente);
  return NextResponse.json({ expediente: await conPlanObras(prisma, expediente) });
}

// Cambio rápido desde la tabla: `{ sectorActual }`, `{ tipoResolucion }`
// (con FRACASA / AUTORIZA, también `autorizaTipo` y `autorizaNumero`)
// o `{ estado }` (cualquier usuario de Resoluciones, queda en el
// historial); `{ situacion }` (estado general: Resoluciones y la jefa);
// `{ agente }` o `{ prioritario }` solo la jefa de la Subdirección (en
// enero, el agente también Resoluciones).
export async function PATCH(request, { params }) {
  const { id } = await params;
  const session = await sesionResoluciones();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  if (session.user.email === EMAIL_JEFA_SUBDIRECCION && CAMPOS_DE_RESOLUCIONES.some(k => k in body)) {
    return NextResponse.json({ error: "Tipo de resolución, estado y sector actual los modifica Resoluciones" }, { status: 403 });
  }
  if (("agente" in body && !puedeAsignar(session.user.email)) || ("prioritario" in body && session.user.email !== EMAIL_JEFA_SUBDIRECCION)) {
    return NextResponse.json({ error: "Solo la jefa de la Subdirección puede cambiar la asignación o la prioridad" }, { status: 403 });
  }
  const existente = await prisma.expedienteResolucion.findUnique({ where: { id } });
  if (!existente) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  let data = {};
  for (const k of ["sectorActual", "tipoResolucion", "autorizaTipo", "autorizaNumero", "estado", "agente"]) {
    if (k in body) data[k] = String(body[k] || "").trim() || null;
  }
  // Si el tipo de resolución pasa a uno que adjudica, el motivo de no
  // adjudicación se borra.
  const errorAgente = await errorDeAgente(prisma, data, existente.agente);
  if (errorAgente) return NextResponse.json({ error: errorAgente }, { status: 400 });
  if ("tipoResolucion" in data && !pideMotivoResolucion(data.tipoResolucion)) data.motivoNoAdjudicacion = null;
  if ("prioritario" in body) data.prioritario = body.prioritario === true;
  if ("situacion" in body) data.situacion = datosResolucion({ situacion: body.situacion }).situacion;
  if (existente.enPrestamo && data.situacion === "FINALIZADO") {
    return NextResponse.json({ error: "Está en préstamo: sigue en trámite hasta que vuelva a Aperturas" }, { status: 400 });
  }
  data = conAsignacion(existente, await conPrestamo(prisma, existente, conUltimoMovPorSector(existente, await conReingreso(prisma, existente, data, body.reingreso))));
  const cambios = registrosDeCambios(existente, data, session.user.name);
  const expediente = await prisma.expedienteResolucion.update({
    where: { id },
    data: { ...data, movimientos: cambios.length ? { create: cambios } : undefined },
    include: INCLUDE_RESOLUCION,
  });
  await avisarSiEsJefa(prisma, session, existente, data, expediente);
  await marcarAsignado(prisma, expediente);
  await auditarCambios(session, "cambio-rapido", existente, data, expediente);
  return NextResponse.json({ expediente: await conPlanObras(prisma, expediente) });
}

// Borrado: el registro de auditoría guarda la copia completa (con su
// historial), que se pierde con el expediente.
export async function DELETE(request, { params }) {
  const { id } = await params;
  const session = await sesionResoluciones();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const copia = await prisma.expedienteResolucion.findUnique({ where: { id }, include: { movimientos: { orderBy: { creadoEn: "asc" } } } });
  const { count } = await prisma.expedienteResolucion.deleteMany({ where: { id } });
  if (count === 0) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  await registrarAuditoria(prisma, session, {
    panel: "resoluciones", accion: "borrado", exp: copia?.exp, registroId: id,
    detalle: { objeto: copia?.objeto, esEscrito: copia?.esEscrito, copia },
  });
  return NextResponse.json({ ok: true });
}

// Edición o cambio rápido: solo si cambió algo.
async function auditarCambios(session, accion, existente, datos, expediente) {
  const cambios = cambiosParaAuditoria(existente, datos, expediente);
  if (!cambios.length) return;
  await registrarAuditoria(prisma, session, {
    panel: "resoluciones", accion, exp: expediente.exp, registroId: expediente.id, detalle: { objeto: expediente.objeto, cambios },
  });
}
