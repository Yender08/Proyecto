"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LazyAdminMap from "@/components/LazyAdminMap";
import LiveRecordControls from "@/components/LiveRecordControls";
import { Card, ErrorText, Field, PageHeader, buttonClass, inputClass } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { useLiveTrack } from "@/lib/useLiveTrack";
import { polylineLengthMeters, type Point } from "@/lib/geo";
import { apiRequest } from "@/lib/apiClient";
import { snapPathToRoads } from "@/lib/snapToRoad";
import type { RouteGeometryDTO } from "@/lib/types";

const COLOR_OPTIONS = [
  "#2563eb",
  "#16a34a",
  "#f97316",
  "#9333ea",
  "#dc2626",
  "#0891b2",
  "#ca8a04",
  "#be185d",
];

export default function NuevaRutaPage() {
  const router = useRouter();
  const [existingRoutes, setExistingRoutes] = useState<RouteGeometryDTO[]>([]);
  const [path, setPath] = useState<Point[]>([]);
  const [form, setForm] = useState({
    code: "",
    name: "",
    description: "",
    color: COLOR_OPTIONS[0],
    avgSpeedKmh: 18,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapping, setSnapping] = useState(false);

  const liveTrack = useLiveTrack((p) => setPath((prev) => [...prev, p]));

  async function snapToRoads() {
    setSnapping(true);
    setError(null);
    const result = await snapPathToRoads(path);
    setSnapping(false);
    if (!result) {
      setError(
        "No se pudo ajustar el trazado a las calles. Intenta de nuevo o guarda el trazado dibujado.",
      );
      return;
    }
    setPath(result.path);
  }

  useEffect(() => {
    // Solo son una referencia de fondo: si no cargan, igual se puede trazar.
    apiRequest<RouteGeometryDTO[]>("/api/admin/routes", "").then((result) => {
      if (result.ok) setExistingRoutes(result.data);
    });
  }, []);

  function undoLastPoint() {
    setPath((p) => p.slice(0, -1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.code || !form.name) {
      setError("Código y nombre son requeridos");
      return;
    }
    if (path.length < 2) {
      setError("Dibuja el trazado en el mapa (mínimo 2 puntos)");
      return;
    }
    setSaving(true);
    const result = await apiRequest<{ id: string }>(
      "/api/admin/routes",
      "No se pudo crear la ruta",
      { method: "POST", body: { ...form, path } },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(`/admin/rutas/${result.data.id}`);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        href="/admin/rutas"
        className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand-700 hover:text-brand-900"
      >
        <ArrowLeftIcon size={16} />
        Rutas
      </Link>
      <PageHeader
        title="Nueva ruta"
        description="Haz clic sobre el mapa para ir trazando el recorrido de la ruta, en orden."
      />

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card>
          <div className="space-y-4">
            <Field label="Código">
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={inputClass}
                placeholder="R1"
              />
            </Field>
            <Field label="Nombre">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
                placeholder="Bella Vista – Centro"
              />
            </Field>
            <Field label="Descripción">
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputClass}
                rows={2}
              />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-slate-700">Color</legend>
              <div className="flex flex-wrap gap-2.5">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setForm({ ...form, color: c })}
                    aria-label={`Color ${c}`}
                    aria-pressed={form.color === c}
                    className={`focus-ring h-7 w-7 rounded-full ${
                      form.color === c ? "ring-2 ring-slate-900 ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </fieldset>
            <Field label="Velocidad promedio (km/h)">
              <input
                type="number"
                value={form.avgSpeedKmh}
                onChange={(e) => setForm({ ...form, avgSpeedKmh: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={undoLastPoint}
                disabled={path.length === 0 || liveTrack.recording}
                className={buttonClass("secondary", "sm", "flex-1")}
              >
                Deshacer punto
              </button>
              <button
                type="button"
                onClick={() => setPath([])}
                disabled={path.length === 0 || liveTrack.recording}
                className={buttonClass("secondary", "sm", "flex-1")}
              >
                Limpiar
              </button>
            </div>
            <p className="text-xs text-slate-600">{path.length} puntos trazados</p>

            <button
              type="button"
              onClick={snapToRoads}
              disabled={path.length < 2 || liveTrack.recording || snapping}
              className={buttonClass("accent", "sm", "w-full")}
            >
              {snapping ? "Ajustando al trazado real…" : "Ajustar a las calles"}
            </button>

            <LiveRecordControls
              recording={liveTrack.recording}
              error={liveTrack.error}
              accuracyMeters={liveTrack.accuracyMeters}
              distanceMeters={polylineLengthMeters(path)}
              pointCount={path.length}
              onStart={liveTrack.start}
              onStop={liveTrack.stop}
            />

            {error && <ErrorText>{error}</ErrorText>}

            <button
              type="submit"
              disabled={saving}
              className={buttonClass("primary", "md", "w-full")}
            >
              {saving ? "Guardando…" : "Guardar ruta"}
            </button>
          </div>
        </Card>

        {/* En móvil el mapa va primero; en escritorio acompaña al desplazarse. */}
        <div className="order-first lg:sticky lg:top-8 lg:order-none lg:self-start">
          <LazyAdminMap
            path={path}
            pathColor={form.color}
            backgroundRoutes={existingRoutes}
            onMapClick={liveTrack.recording ? undefined : (p) => setPath((prev) => [...prev, p])}
            livePosition={liveTrack.recording ? (path[path.length - 1] ?? null) : null}
          />
        </div>
      </form>
    </div>
  );
}
