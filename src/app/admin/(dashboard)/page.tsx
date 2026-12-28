import { prisma } from "@/lib/db";
import StatCard from "@/components/StatCard";
import { Card, PageHeader } from "@/components/ui";
import { RouteIcon, StopIcon } from "@/components/icons";
import LazyMap from "@/components/LazyMap";
import type { RouteDTO } from "@/lib/types";
import type { Point } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [routes, stops, routeCount] = await Promise.all([
    prisma.route.findMany({ where: { active: true } }),
    // Sin las paradas sueltas que dejaron rutas ya eliminadas.
    prisma.stop.findMany({ where: { routes: { some: {} } } }),
    prisma.route.count({ where: { active: true } }),
  ]);

  const routeDTOs: RouteDTO[] = routes.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description,
    color: r.color,
    path: r.path as unknown as Point[],
    active: r.active,
    stops: [],
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Panel general"
        description="Cobertura de la red de transporte registrada."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <StatCard label="Rutas activas" value={routeCount} icon={<RouteIcon />} />
        <StatCard label="Paradas registradas" value={stops.length} icon={<StopIcon />} />
      </div>

      <Card title="Red de rutas registrada">
        <LazyMap routes={routeDTOs} stops={stops} heightClassName="h-[55vh]" />
      </Card>
    </div>
  );
}
