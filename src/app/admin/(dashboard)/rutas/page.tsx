"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DataTable, PageHeader, badgeClass, buttonClass } from "@/components/ui";
import { PlusIcon } from "@/components/icons";

interface RouteRow {
  id: string;
  code: string;
  name: string;
  color: string;
  active: boolean;
  stopCount: number;
  vehicleCount: number;
  activeVehicleCount: number;
}

export default function AdminRutasPage() {
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/routes")
      .then((r) => r.json())
      .then((data) => {
        setRoutes(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Rutas"
        description="Trazados y paradas registrados del sistema de transporte."
        actions={
          <Link href="/admin/rutas/nueva" className={buttonClass()}>
            <PlusIcon size={16} />
            Nueva ruta
          </Link>
        }
      />

      <DataTable
        columns={["Ruta", "Paradas", "Unidades activas", "Total unidades", "Estado"]}
        loading={loading}
        empty={routes.length === 0}
        emptyText="Aún no hay rutas registradas."
      >
        {routes.map((r) => (
          <tr key={r.id} className="hover:bg-slate-50">
            <td>
              <Link
                href={`/admin/rutas/${r.id}`}
                className="focus-ring flex items-center gap-2.5 rounded hover:text-brand-700"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: r.color }}
                />
                <span className="font-semibold">{r.code}</span>
                <span className="text-slate-600">{r.name}</span>
              </Link>
            </td>
            <td className="tabular-nums">{r.stopCount}</td>
            <td className="font-medium tabular-nums text-emerald-700">{r.activeVehicleCount}</td>
            <td className="tabular-nums">{r.vehicleCount}</td>
            <td>
              <span className={badgeClass(r.active ? "success" : "neutral")}>
                {r.active ? "Activa" : "Inactiva"}
              </span>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
