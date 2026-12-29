import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { actor, logActivity } from "@/lib/activity";
import { requireSession } from "@/lib/requireAuth";
import { apiErrorResponse } from "@/lib/apiError";
import { isValidPath, isValidSpeed } from "@/lib/routeInput";
import type { Point } from "@/lib/geo";

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const routes = await prisma.route.findMany({
    include: {
      _count: { select: { stops: true } },
    },
    orderBy: { code: "asc" },
  });

  return NextResponse.json(
    routes.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      color: r.color,
      path: r.path as unknown as Point[],
      active: r.active,
      avgSpeedKmh: r.avgSpeedKmh,
      stopCount: r._count.stops,
    }))
  );
}

export async function POST(req: Request) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const path: unknown = body?.path;

  if (!body?.code || !body?.name || !isValidPath(path)) {
    return NextResponse.json(
      { error: "code, name y un trazado (path) con al menos 2 puntos son requeridos" },
      { status: 400 }
    );
  }

  const avgSpeedKmh = body.avgSpeedKmh ?? 18;
  if (!isValidSpeed(avgSpeedKmh)) {
    return NextResponse.json(
      { error: "La velocidad promedio debe ser mayor que cero" },
      { status: 400 }
    );
  }

  try {
    const route = await prisma.route.create({
      data: {
        code: body.code,
        name: body.name,
        description: body.description || null,
        color: body.color || "#2563eb",
        avgSpeedKmh,
        path,
      },
    });
    await logActivity(req, actor(auth.session), "ROUTE_CREATED", `${route.code} · ${route.name}`);
    return NextResponse.json(route, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err, { duplicate: `Ya existe una ruta con el código ${body.code}` });
  }
}
