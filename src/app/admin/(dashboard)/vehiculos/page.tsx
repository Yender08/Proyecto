"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import {
  Card,
  DataTable,
  ErrorText,
  Field,
  PageHeader,
  StatusSelect,
  buttonClass,
  inputClass,
  selectClass,
  type Tone,
} from "@/components/ui";

interface VehicleRow {
  id: string;
  code: string;
  plate: string;
  capacity: number;
  status: "ACTIVE" | "MAINTENANCE" | "OUT_OF_SERVICE";
  routeId: string | null;
  routeCode: string | null;
  routeName: string | null;
}

interface RouteOption {
  id: string;
  code: string;
  name: string;
}

const STATUS_LABEL: Record<VehicleRow["status"], string> = {
  ACTIVE: "Activa",
  MAINTENANCE: "Mantenimiento",
  OUT_OF_SERVICE: "Fuera de servicio",
};

const STATUS_TONE: Record<VehicleRow["status"], Tone> = {
  ACTIVE: "success",
  MAINTENANCE: "warning",
  OUT_OF_SERVICE: "danger",
};

export default function VehiculosPage() {
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: "", plate: "", routeId: "", capacity: 30 });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [vRes, rRes] = await Promise.all([
      fetch("/api/admin/vehicles"),
      fetch("/api/admin/routes"),
    ]);
    setVehicles(await vRes.json());
    const routeData = await rRes.json();
    setRoutes(routeData.map((r: RouteOption) => ({ id: r.id, code: r.code, name: r.name })));
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    load();
  }, []);

  async function updateVehicle(id: string, patch: Partial<VehicleRow>) {
    await fetch(`/api/admin/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  }

  async function removeVehicle(id: string) {
    if (!confirm("¿Eliminar esta unidad?")) return;
    await fetch(`/api/admin/vehicles/${id}`, { method: "DELETE" });
    load();
  }

  async function createVehicle(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.code || !form.plate) {
      setError("Código y placa son requeridos");
      return;
    }
    setCreating(true);
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        plate: form.plate,
        routeId: form.routeId || null,
        capacity: Number(form.capacity),
      }),
    });
    setCreating(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo crear la unidad");
      return;
    }
    setForm({ code: "", plate: "", routeId: "", capacity: 30 });
    load();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Flota"
        description="Asigna rutas, controla el estado operativo y da de alta nuevas unidades."
      />

      <Card title="Agregar unidad">
        <form
          onSubmit={createVehicle}
          className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr_0.8fr_auto]"
        >
          <Field label="Código">
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className={inputClass}
              placeholder="R1-06"
            />
          </Field>
          <Field label="Placa">
            <input
              value={form.plate}
              onChange={(e) => setForm({ ...form, plate: e.target.value })}
              className={inputClass}
              placeholder="ABC123"
            />
          </Field>
          <Field label="Ruta">
            <select
              value={form.routeId}
              onChange={(e) => setForm({ ...form, routeId: e.target.value })}
              className={selectClass}
            >
              <option value="">Sin asignar</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Capacidad">
            <input
              type="number"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
              className={inputClass}
            />
          </Field>
          <button type="submit" disabled={creating} className={buttonClass()}>
            {creating ? "Creando…" : "Agregar unidad"}
          </button>
          {error && <ErrorText className="sm:col-span-2 lg:col-span-5">{error}</ErrorText>}
        </form>
      </Card>

      <DataTable
        columns={["Código", "Placa", "Ruta", "Estado", ""]}
        loading={loading && vehicles.length === 0}
        empty={vehicles.length === 0}
        emptyText="No hay unidades registradas."
      >
        {vehicles.map((v) => (
          <tr key={v.id}>
            <td className="font-medium text-slate-900">{v.code}</td>
            <td className="text-slate-600">{v.plate}</td>
            <td>
              <select
                value={v.routeId ?? ""}
                onChange={(e) => updateVehicle(v.id, { routeId: e.target.value || null } as never)}
                aria-label="Ruta de la unidad"
                className={clsx(selectClass, "max-w-40")}
              >
                <option value="">Sin asignar</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code}
                  </option>
                ))}
              </select>
            </td>
            <td>
              <StatusSelect
                value={v.status}
                options={STATUS_LABEL}
                tone={STATUS_TONE[v.status]}
                label="Estado de la unidad"
                onChange={(status) => updateVehicle(v.id, { status })}
              />
            </td>
            <td className="text-right">
              <button onClick={() => removeVehicle(v.id)} className={buttonClass("danger", "sm")}>
                Eliminar
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
