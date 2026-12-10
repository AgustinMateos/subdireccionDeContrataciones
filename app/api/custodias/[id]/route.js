import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sesionCuadroIyV, puedeEditar, puedeEliminar } from "@/lib/cuadroIyVServidor";
import { registrarAuditoria } from "@/lib/auditoria";
import { datosCustodia, faltaEnCustodia } from "@/lib/custodiasPolicia";

const CAMPOS = { beneficiario: "Beneficiario", grupo: "Sección", domicilio: "Domicilio", responsable: "Juez / Responsable", franjas: "Horario y modalidad", personal: "Personal asignado", notas: "Notas", fojas: "Fs / Ref." };
const comoTexto = v => (v == null ? null : typeof v === "string" ? v : JSON.stringify(v));

// Modificación: queda en el registro de auditoría qué cambió.
export async function PUT(request, { params }) {
  const { id } = await params;
  const session = await sesionCuadroIyV();
  if (!session || !puedeEditar(session)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const existente = await prisma.custodiaPolicia.findUnique({ where: { id } });
  if (!existente) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  const datos = datosCustodia(await request.json());
  const falta = faltaEnCustodia(datos);
  if (falta) return NextResponse.json({ error: falta }, { status: 400 });
  const cambios = Object.entries(CAMPOS)
    .filter(([k]) => comoTexto(existente[k]) !== comoTexto(datos[k]))
    .map(([k, campo]) => ({ campo, anterior: comoTexto(existente[k]), nuevo: comoTexto(datos[k]) }));
  const custodia = await prisma.custodiaPolicia.update({ where: { id }, data: datos });
  if (cambios.length) {
    await registrarAuditoria(prisma, session, { panel: "custodias", accion: "edicion", registroId: id, detalle: { beneficiario: custodia.beneficiario, cambios } });
  }
  return NextResponse.json({ custodia });
}

// Borrado: la auditoría guarda la copia completa.
export async function DELETE(request, { params }) {
  const { id } = await params;
  const session = await sesionCuadroIyV();
  if (!session || !puedeEliminar(session)) return NextResponse.json({ error: "Solo administradores pueden eliminar custodias" }, { status: 403 });
  const copia = await prisma.custodiaPolicia.findUnique({ where: { id } });
  const { count } = await prisma.custodiaPolicia.deleteMany({ where: { id } });
  if (count === 0) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  await registrarAuditoria(prisma, session, { panel: "custodias", accion: "borrado", registroId: id, detalle: { beneficiario: copia?.beneficiario, copia } });
  return NextResponse.json({ ok: true });
}
