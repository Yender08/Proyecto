import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { actor, logActivity } from "@/lib/activity";
import { describeRouteChanges } from "@/lib/activityTypes";
import { requireAdmin, requireSession } from "@/lib/requireAuth";
import { apiErrorResponse } from "@/lib/apiError";
import { isValidPath, isValidSpeed } from "@/lib/routeInput";
import { resequenceStops } from "@/lib/stopOrder";
import type { Point } from "@/lib/geo";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const route = await prisma.route.findUnique({
    where: { id },
    include: { stops: { include: { stop: true }, orderBy: { sequence: "asc" } } },
  });

  if (!route) {
    return NextResponse.json({ error: "Ruta no encontrada" }, { status: 404 });
  }

  return NextResponse.json({
    id: route.id,
    code: route.code,
    name: route.name,
    description: route.description,
    color: route.color,
    avgSpeedKmh: route.avgSpeedKmh,
    active: route.active,
    canDelete: auth.session.role === "ADMIN",
    path: route.path as unknown as Point[],
    stops: route.stops.map((rs) => ({
      id: rs.stop.id,
      name: rs.stop.name,
      lat: rs.stop.lat,
      lng: rs.stop.lng,
      sequence: rs.sequence,
    })),
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.description !== undefined) data.description = body.description;
  if (body.color !== undefined) data.color = body.color;
  if (body.avgSpeedKmh !== undefined) {
    if (!isValidSpeed(body.avgSpeedKmh)) {
      return NextResponse.json(
        { error: "La velocidad promedio debe ser mayor que cero" },
        { status: 400 }
      );
    }
    data.avgSpeedKmh = body.avgSpeedKmh;
  }
  if (body.active !== undefined) data.active = Boolean(body.active);
  if (body.path !== undefined) {
    if (!isValidPath(body.path)) {
      return NextResponse.json(
        { error: "El trazado necesita al menos 2 puntos válidos" },
        { status: 400 }
      );
    }
    data.path = body.path;
  }

  try {
    const [before, route] = await prisma.$transaction(async (tx) => {
      const previous = await tx.route.findUniqueOrThrow({ where: { id } });
      const updated = await tx.route.update({ where: { id }, data });
      // Con otro trazado, las paradas pueden quedar en otro orden.
      if (data.path) await resequenceStops(tx, id, body.path);
      return [previous, updated] as const;
    });
    const changes = describeRouteChanges(before, route);
    if (changes) {
      await logActivity(req, actor(auth.session), "ROUTE_UPDATED", `${route.code} · ${changes}`);
    }
    return NextResponse.json(route);
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La ruta ya no existe" });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  try {
    const [, route] = await prisma.$transaction([
      // Se van con la ruta las paradas que solo ella usa; las compartidas quedan.
      prisma.stop.deleteMany({
        where: { routes: { some: { routeId: id }, every: { routeId: id } } },
      }),
      prisma.route.delete({ where: { id } }),
    ]);
    await logActivity(req, actor(auth.session), "ROUTE_DELETED", `${route.code} · ${route.name}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, { notFound: "La ruta ya no existe" });
  }
}
