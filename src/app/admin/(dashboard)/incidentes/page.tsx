"use client";

import { useEffect, useState } from "react";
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
import type { IncidentDTO } from "@/lib/types";

interface RouteOption {
  id: string;
  code: string;
  name: string;
}

const TYPE_LABEL: Record<IncidentDTO["type"], string> = {
  ACCIDENTE: "Accidente",
  AVERIA: "Avería",
  TRAFICO: "Tráfico",
  DESVIO: "Desvío",
  OTRO: "Otro",
};

const STATUS_LABEL: Record<IncidentDTO["status"], string> = {
  ABIERTA: "Abierta",
  EN_ATENCION: "En atención",
  RESUELTA: "Resuelta",
};

const STATUS_TONE: Record<IncidentDTO["status"], Tone> = {
  ABIERTA: "danger",
  EN_ATENCION: "warning",
  RESUELTA: "success",
};

export default function IncidentesPage() {
  const [incidents, setIncidents] = useState<IncidentDTO[]>([]);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    type: "TRAFICO" as IncidentDTO["type"],
    description: "",
    routeId: "",
    lat: "10.6427",
    lng: "-71.6125",
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [iRes, rRes] = await Promise.all([
      fetch("/api/admin/incidents"),
      fetch("/api/admin/routes"),
    ]);
    setIncidents(await iRes.json());
    const routeData = await rRes.json();
    setRoutes(routeData.map((r: RouteOption) => ({ id: r.id, code: r.code, name: r.name })));
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    load();
  }, []);

  async function updateStatus(id: string, status: IncidentDTO["status"]) {
    await fetch(`/api/admin/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function createIncident(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.description.trim()) {
      setError("Describe la incidencia");
      return;
    }
    setCreating(true);
    const res = await fetch("/api/admin/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.type,
        description: form.description,
        routeId: form.routeId || null,
        lat: Number(form.lat),
        lng: Number(form.lng),
      }),
    });
    setCreating(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo registrar la incidencia");
      return;
    }
    setForm({ ...form, description: "" });
    load();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Incidencias"
        description="Registra y da seguimiento a accidentes, averías, tráfico y desvíos."
      />

      <Card title="Nueva incidencia">
        <form onSubmit={createIncident} className="grid items-end gap-4 sm:grid-cols-6">
          <Field label="Tipo" className="sm:col-span-2">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as IncidentDTO["type"] })}
              className={selectClass}
            >
              {Object.entries(TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Descripción" className="sm:col-span-4">
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
              placeholder="Describe lo ocurrido"
            />
          </Field>
          <Field label="Ruta afectada" className="sm:col-span-2">
            <select
              value={form.routeId}
              onChange={(e) => setForm({ ...form, routeId: e.target.value })}
              className={selectClass}
            >
              <option value="">Sin especificar</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Latitud" className="sm:col-span-2">
            <input
              value={form.lat}
              onChange={(e) => setForm({ ...form, lat: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Longitud" className="sm:col-span-2">
            <input
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: e.target.value })}
              className={inputClass}
            />
          </Field>
          <button
            type="submit"
            disabled={creating}
            className={buttonClass("primary", "md", "sm:col-span-6 sm:justify-self-end")}
          >
            {creating ? "Registrando…" : "Registrar incidencia"}
          </button>
          {error && <ErrorText className="sm:col-span-6">{error}</ErrorText>}
        </form>
      </Card>

      <DataTable
        columns={["Tipo", "Descripción", "Ruta", "Reportada", "Estado"]}
        loading={loading && incidents.length === 0}
        empty={incidents.length === 0}
        emptyText="No hay incidencias registradas."
      >
        {incidents.map((i) => (
          <tr key={i.id}>
            <td className="font-medium">{TYPE_LABEL[i.type]}</td>
            <td className="text-slate-600">{i.description}</td>
            <td>{i.routeCode ?? "—"}</td>
            <td className="whitespace-nowrap text-xs tabular-nums text-slate-600">
              {new Date(i.createdAt).toLocaleString("es-VE")}
            </td>
            <td>
              <StatusSelect
                value={i.status}
                options={STATUS_LABEL}
                tone={STATUS_TONE[i.status]}
                label="Estado de la incidencia"
                onChange={(status) => updateStatus(i.id, status)}
              />
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
