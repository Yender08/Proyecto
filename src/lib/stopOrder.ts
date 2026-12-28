import type { Prisma } from "@prisma/client";
import { cumulativeDistances, projectPointToPath, type Point } from "./geo";

/** Ordena paradas según el punto del trazado por donde pasa cada una. */
export function sortStopsAlongPath<T extends { lat: number; lng: number }>(
  path: Point[],
  stops: T[],
): T[] {
  const cum = cumulativeDistances(path);
  return stops
    .map((stop) => ({
      stop,
      fraction: projectPointToPath(path, [stop.lat, stop.lng], cum).fraction,
    }))
    .sort((a, b) => a.fraction - b.fraction)
    .map(({ stop }) => stop);
}

/** Renumera las paradas de una ruta para que sigan el trazado dado. */
export async function resequenceStops(
  tx: Prisma.TransactionClient,
  routeId: string,
  path: Point[],
): Promise<void> {
  const routeStops = await tx.routeStop.findMany({
    where: { routeId },
    include: { stop: true },
    orderBy: { sequence: "asc" },
  });
  const ordered = sortStopsAlongPath(
    path,
    routeStops.map((rs) => ({
      id: rs.id,
      sequence: rs.sequence,
      lat: rs.stop.lat,
      lng: rs.stop.lng,
    })),
  );
  for (const [index, rs] of ordered.entries()) {
    if (rs.sequence !== index) {
      await tx.routeStop.update({ where: { id: rs.id }, data: { sequence: index } });
    }
  }
}
