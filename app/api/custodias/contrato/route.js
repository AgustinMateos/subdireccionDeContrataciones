import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sesionCuadroIyV, puedeEditar } from "@/lib/cuadroIyVServidor";
import { registrarAuditoria } from "@/lib/auditoria";
import { fuerzaCustodia, datosContrato } from "@/lib/custodiasPolicia";

// Contrato anual de las custodias de una fuerza: ?fuerza=PNA&anio=2026. `contrato` es null si ese
// año todavía no se cargó; `anios`, los años que tienen contrato.
export async function GET(request) {
  if (!(await sesionCuadroIyV())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const anio = Number(params.get("anio"));
  const fuerza = fuerzaCustodia(params.get("fuerza") || "PNA");
  if (!fuerza) return NextResponse.json({ error: "Fuerza inválida" }, { status: 400 });
  const [contrato, anios] = await Promise.all([
    Number.isInteger(anio) ? prisma.contratoCustodia.findUnique({ where: { fuerza_anio: { fuerza, anio } } }) : null,
    prisma.contratoCustodia.findMany({ where: { fuerza }, select: { anio: true }, orderBy: { anio: "desc" } }),
  ]);
  return NextResponse.json({ contrato, anios: anios.map(a => a.anio) });
}

// Guarda (crea o actualiza) el contrato de un año.
export async function PUT(request) {
  const session = await sesionCuadroIyV();
  if (!session || !puedeEditar(session)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const body = await request.json();
  const fuerza = fuerzaCustodia(body?.fuerza || "PNA");
  if (!fuerza) return NextResponse.json({ error: "Fuerza inválida" }, { status: 400 });
  const { datos, error } = datosContrato(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const clave = { fuerza_anio: { fuerza, anio: datos.anio } };
  const anterior = await prisma.contratoCustodia.findUnique({ where: clave });
  const contrato = await prisma.contratoCustodia.upsert({ where: clave, create: { ...datos, fuerza }, update: datos });
  await registrarAuditoria(prisma, session, {
    panel: "custodias", accion: anterior ? "edicion" : "alta", registroId: contrato.id,
    detalle: { fuerza, contrato: datos.anio, anterior: anterior && { desde: anterior.desde, hasta: anterior.hasta, expediente: anterior.expediente, valoresPorMes: anterior.valoresPorMes, judicialesComputados: anterior.judicialesComputados }, nuevo: datos },
  });
  return NextResponse.json({ contrato });
}
