import { prisma } from "./db";
import type { Point } from "./geo";
import type { RouteForRouting } from "./routing";

/** Rutas activas con sus paradas en orden, listas para el planificador. */
export async function loadRoutesForPlanner(): Promise<RouteForRouting[]> {
  const routes = await prisma.route.findMany({
    where: { active: true },
    include: { stops: { include: { stop: true }, orderBy: { sequence: "asc" } } },
    orderBy: { code: "asc" },
  });

  return routes.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    color: r.color,
    path: r.path as unknown as Point[],
    avgSpeedKmh: r.avgSpeedKmh,
    stops: r.stops.map((rs) => ({
      id: rs.stop.id,
      name: rs.stop.name,
      lat: rs.stop.lat,
      lng: rs.stop.lng,
    })),
  }));
}
