import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HOJAS_IYV, datosFilaIyV, separarOcResolIyV } from "@/lib/cuadroIyV";
import { INCLUDE_FILA_IYV, puedeEditar, registrosDeCambiosIyV, sesionCuadroIyV } from "@/lib/cuadroIyVServidor";

// Todas las filas del cuadro (las cuatro solapas), en el orden de la planilla.
export async function GET() {
  if (!(await sesionCuadroIyV())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const [filas, observaciones] = await Promise.all([
    prisma.filaCuadroIyV.findMany({ include: INCLUDE_FILA_IYV, orderBy: [{ hoja: "asc" }, { orden: "asc" }, { creadoEn: "asc" }] }),
    prisma.observacionIyV.findMany({ orderBy: [{ fecha: "asc" }, { creadoEn: "asc" }] }),
  ]);
  // Filas con "OC / Resol." en un solo campo: se separan (una sola vez,
  // queda guardado) en N° de OC y N° de resolución.
  const separadas = filas.map(f => [f, separarOcResolIyV(f.hoja, f.datos)]).filter(([, d]) => d);
  if (separadas.length) {
    await prisma.$transaction(separadas.map(([f, datos]) => prisma.filaCuadroIyV.update({ where: { id: f.id }, data: { datos }, select: { id: true } })));
    for (const [f, datos] of separadas) f.datos = datos;
  }
  return NextResponse.json({ filas, observaciones });
}

// Alta de una fila al final de su solapa.
export async function POST(request) {
  const session = await sesionCuadroIyV();
  if (!session || !puedeEditar(session)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const body = await request.json();
  const hoja = body.hoja;
  if (!HOJAS_IYV[hoja]) return NextResponse.json({ error: "Solapa desconocida" }, { status: 400 });
  const datos = datosFilaIyV(hoja, body.datos);
  if (!datos.objeto && !datos.exp) return NextResponse.json({ error: "Completá al menos el objeto o el N° de expediente" }, { status: 400 });
  const ultima = await prisma.filaCuadroIyV.findFirst({ where: { hoja }, orderBy: { orden: "desc" }, select: { orden: true } });
  const fila = await prisma.filaCuadroIyV.create({
    data: { hoja, orden: (ultima?.orden ?? -1) + 1, datos, movimientos: { create: registrosDeCambiosIyV(hoja, null, datos, session.user.name) } },
    include: INCLUDE_FILA_IYV,
  });
  return NextResponse.json({ fila });
}
