"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DataTable, ErrorText, PageHeader, badgeClass, buttonClass } from "@/components/ui";
import { PlusIcon } from "@/components/icons";
import { apiRequest } from "@/lib/apiClient";

interface RouteRow {
  id: string;
  code: string;
  name: string;
  color: string;
  active: boolean;
  stopCount: number;
}

export default function AdminRutasPage() {
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<RouteRow[]>("/api/admin/routes", "No se pudieron cargar las rutas").then(
      (result) => {
        if (result.ok) setRoutes(result.data);
        else setError(result.error);
        setLoading(false);
      },
    );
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

      {error && <ErrorText>{error}</ErrorText>}

      <DataTable
        columns={["Ruta", "Paradas", "Estado"]}
        loading={loading}
        empty={routes.length === 0}
        emptyText={error ? "No se pudieron mostrar las rutas." : "Aún no hay rutas registradas."}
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
