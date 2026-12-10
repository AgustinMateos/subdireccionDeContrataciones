import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sesionCuadroIyV, puedeEditar } from "@/lib/cuadroIyVServidor";
import { registrarAuditoria } from "@/lib/auditoria";
import { FUERZA_CUSTODIA, datosContrato } from "@/lib/custodiasPolicia";

// Contrato anual de las custodias: ?anio=2026. `contrato` es null si ese
// año todavía no se cargó; `anios`, los años que tienen contrato.
export async function GET(request) {
  if (!(await sesionCuadroIyV())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const anio = Number(new URL(request.url).searchParams.get("anio"));
  const [contrato, anios] = await Promise.all([
    Number.isInteger(anio) ? prisma.contratoCustodia.findUnique({ where: { fuerza_anio: { fuerza: FUERZA_CUSTODIA, anio } } }) : null,
    prisma.contratoCustodia.findMany({ where: { fuerza: FUERZA_CUSTODIA }, select: { anio: true }, orderBy: { anio: "desc" } }),
  ]);
  return NextResponse.json({ contrato, anios: anios.map(a => a.anio) });
}

// Guarda (crea o actualiza) el contrato de un año.
export async function PUT(request) {
  const session = await sesionCuadroIyV();
  if (!session || !puedeEditar(session)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const { datos, error } = datosContrato(await request.json());
  if (error) return NextResponse.json({ error }, { status: 400 });
  const clave = { fuerza_anio: { fuerza: FUERZA_CUSTODIA, anio: datos.anio } };
  const anterior = await prisma.contratoCustodia.findUnique({ where: clave });
  const contrato = await prisma.contratoCustodia.upsert({ where: clave, create: { ...datos, fuerza: FUERZA_CUSTODIA }, update: datos });
  await registrarAuditoria(prisma, session, {
    panel: "custodias", accion: anterior ? "edicion" : "alta", registroId: contrato.id,
    detalle: { contrato: datos.anio, anterior: anterior && { desde: anterior.desde, hasta: anterior.hasta, expediente: anterior.expediente, valoresPorMes: anterior.valoresPorMes }, nuevo: datos },
  });
  return NextResponse.json({ contrato });
}
