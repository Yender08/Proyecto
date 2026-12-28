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
  if (!body?.name) {
    return NextResponse.json({ error: "name es requerido" }, { status: 400 });
  }

  try {
    const stop = await prisma.stop.update({ where: { id }, data: { name: body.name } });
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
