import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/requireAuth";
import { apiErrorResponse } from "@/lib/apiError";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Escribe un nombre para la parada" }, { status: 400 });
  }

  try {
    const stop = await prisma.stop.update({ where: { id }, data: { name } });
    return NextResponse.json(stop);
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La parada ya no existe" });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  try {
    await prisma.stop.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La parada ya no existe" });
  }
}
