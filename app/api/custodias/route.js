import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sesionCuadroIyV, puedeEditar } from "@/lib/cuadroIyVServidor";
import { registrarAuditoria } from "@/lib/auditoria";
import { fuerzaCustodia, datosCustodia, faltaEnCustodia, faltanModulos, completarFranjas } from "@/lib/custodiasPolicia";

// Custodias de una fuerza (?fuerza=PNA o PCABA; solapa Policía de
// Informática y Varios), en el orden de la planilla.
export async function GET(request) {
  if (!(await sesionCuadroIyV())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const fuerza = fuerzaCustodia(new URL(request.url).searchParams.get("fuerza") || "PNA");
  if (!fuerza) return NextResponse.json({ error: "Fuerza inválida" }, { status: 400 });
  const custodias = await prisma.custodiaPolicia.findMany({
    where: { fuerza },
    orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
  });
  // Una sola vez: a las franjas cargadas antes del control de módulos se
  // les completan periodicidad, módulos por día y efectivos (deducidos del
  // horario; después se corrigen desde la ficha).
  for (const c of custodias.filter(faltanModulos)) {
    c.franjas = completarFranjas(c.franjas);
    await prisma.custodiaPolicia.update({ where: { id: c.id }, data: { franjas: c.franjas } });
  }
  return NextResponse.json({ custodias });
}

// Alta de una custodia, al final de la lista.
export async function POST(request) {
  const session = await sesionCuadroIyV();
  if (!session || !puedeEditar(session)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const body = await request.json();
  const fuerza = fuerzaCustodia(body?.fuerza || "PNA");
  if (!fuerza) return NextResponse.json({ error: "Fuerza inválida" }, { status: 400 });
  const datos = datosCustodia(body);
  const falta = faltaEnCustodia(datos);
  if (falta) return NextResponse.json({ error: falta }, { status: 400 });
  const ultima = await prisma.custodiaPolicia.findFirst({ where: { fuerza }, orderBy: { orden: "desc" }, select: { orden: true } });
  const custodia = await prisma.custodiaPolicia.create({ data: { ...datos, fuerza, orden: (ultima?.orden ?? 0) + 1 } });
  await registrarAuditoria(prisma, session, { panel: "custodias", accion: "alta", registroId: custodia.id, detalle: { fuerza, beneficiario: custodia.beneficiario } });
  return NextResponse.json({ custodia });
}
