import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { actor, logActivity } from "@/lib/activity";
import { requireSession } from "@/lib/requireAuth";
import { apiErrorResponse } from "@/lib/apiError";
import { resequenceStops } from "@/lib/stopOrder";
import type { Point } from "@/lib/geo";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id: routeId } = await params;
  const body = await req.json().catch(() => null);

  if (!body?.name || typeof body.lat !== "number" || typeof body.lng !== "number") {
    return NextResponse.json(
      { error: "name, lat y lng son requeridos" },
      { status: 400 }
    );
  }

  const route = await prisma.route.findUnique({ where: { id: routeId } });
  if (!route) {
    return NextResponse.json({ error: "Ruta no encontrada" }, { status: 404 });
  }

  try {
    const stop = await prisma.$transaction(async (tx) => {
      const created = await tx.stop.create({
        data: { name: body.name, lat: body.lat, lng: body.lng },
      });
      await tx.routeStop.create({ data: { routeId, stopId: created.id, sequence: 0 } });
      await resequenceStops(tx, routeId, route.path as unknown as Point[]);
      return created;
    });
    await logActivity(req, actor(auth.session), "STOP_CREATED", `${stop.name} (ruta ${route.code})`);
    return NextResponse.json(stop, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
