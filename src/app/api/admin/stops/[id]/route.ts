import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { actor, logActivity } from "@/lib/activity";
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
    const before = await prisma.stop.findUniqueOrThrow({ where: { id } });
    const stop = await prisma.stop.update({ where: { id }, data: { name } });
    if (before.name !== name) {
      await logActivity(req, actor(auth.session), "STOP_RENAMED", `${before.name} → ${name}`);
    }
    return NextResponse.json(stop);
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La parada ya no existe" });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  try {
    const stop = await prisma.stop.delete({
      where: { id },
      include: { routes: { select: { route: { select: { code: true } } } } },
    });
    const codes = stop.routes.map((r) => r.route.code).join(", ");
    await logActivity(
      req,
      actor(auth.session),
      "STOP_DELETED",
      codes ? `${stop.name} (ruta ${codes})` : stop.name,
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La parada ya no existe" });
  }
}
