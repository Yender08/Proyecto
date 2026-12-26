import { prisma } from "@/lib/db";
import StatCard from "@/components/StatCard";
import { Card, PageHeader } from "@/components/ui";
import { AlertIcon, BusIcon, OffIcon, RouteIcon, StopIcon, WrenchIcon } from "@/components/icons";
import LazyMap from "@/components/LazyMap";
import type { RouteDTO } from "@/lib/types";
import type { Point } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [routes, vehicleCounts, incidentCounts, stops, routeCount] = await Promise.all([
    prisma.route.findMany({ where: { active: true } }),
    prisma.vehicle.groupBy({ by: ["status"], _count: true }),
    prisma.incident.groupBy({ by: ["status"], _count: true }),
    prisma.stop.findMany(),
    prisma.route.count({ where: { active: true } }),
  ]);

  const activeVehicles = vehicleCounts.find((v) => v.status === "ACTIVE")?._count ?? 0;
  const maintenanceVehicles = vehicleCounts.find((v) => v.status === "MAINTENANCE")?._count ?? 0;
  const outOfServiceVehicles =
    vehicleCounts.find((v) => v.status === "OUT_OF_SERVICE")?._count ?? 0;
  const openIncidents =
    (incidentCounts.find((i) => i.status === "ABIERTA")?._count ?? 0) +
    (incidentCounts.find((i) => i.status === "EN_ATENCION")?._count ?? 0);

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
        description="Cobertura de la red y estado operativo de la flota registrada."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
        <StatCard
          label="Unidades activas"
          value={activeVehicles}
          icon={<BusIcon />}
          tone="success"
        />
        <StatCard
          label="En mantenimiento"
          value={maintenanceVehicles}
          icon={<WrenchIcon />}
          tone="warning"
        />
        <StatCard
          label="Fuera de servicio"
          value={outOfServiceVehicles}
          icon={<OffIcon />}
          tone="danger"
        />
        <StatCard
          label="Incidencias abiertas"
          value={openIncidents}
          icon={<AlertIcon />}
          tone="warning"
        />
        <StatCard label="Rutas activas" value={routeCount} icon={<RouteIcon />} />
        <StatCard label="Paradas registradas" value={stops.length} icon={<StopIcon />} />
      </div>

      <Card title="Red de rutas registrada">
        <LazyMap routes={routeDTOs} stops={stops} heightClassName="h-[55vh]" />
      </Card>
    </div>
  );
}
