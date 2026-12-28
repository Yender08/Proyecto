"use client";

import { useEffect, useState, use as usePromise } from "react";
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
import type { StopDTO } from "@/lib/types";

interface RouteDetail {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color: string;
  avgSpeedKmh: number;
  active: boolean;
  canDelete: boolean;
  path: Point[];
  stops: StopDTO[];
}

type Mode = "view" | "draw-path" | "add-stop";

export default function EditarRutaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = usePromise(params);
  const router = useRouter();

  const [route, setRoute] = useState<RouteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("view");
  const [draftPath, setDraftPath] = useState<Point[]>([]);
  const [pendingStop, setPendingStop] = useState<Point | null>(null);
  const [stopName, setStopName] = useState("");
  const [editingStop, setEditingStop] = useState<{ id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapping, setSnapping] = useState(false);

  const liveTrack = useLiveTrack((p) => setDraftPath((prev) => [...prev, p]));

  async function snapToRoads() {
    setSnapping(true);
    setError(null);
    const result = await snapPathToRoads(draftPath);
    setSnapping(false);
    if (!result) {
      setError(
        "No se pudo ajustar el trazado a las calles. Intenta de nuevo o guarda el trazado dibujado.",
      );
      return;
    }
    setDraftPath(result.path);
  }

  async function load() {
    setLoading(true);
    const result = await apiRequest<RouteDetail>(
      `/api/admin/routes/${id}`,
      "No se pudo cargar la ruta",
    );
    if (result.ok) {
      setRoute(result.data);
      setDraftPath(result.data.path);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function saveMeta() {
    if (!route) return;
    setSaving(true);
    setError(null);
    const result = await apiRequest(
      `/api/admin/routes/${id}`,
      "No se pudieron guardar los cambios",
      {
        method: "PATCH",
        body: {
          name: route.name,
          description: route.description,
          color: route.color,
          avgSpeedKmh: route.avgSpeedKmh,
          active: route.active,
        },
      },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    load();
  }

  async function savePath() {
    if (draftPath.length < 2) {
      setError("El trazado necesita al menos 2 puntos");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await apiRequest(`/api/admin/routes/${id}`, "No se pudo guardar el trazado", {
      method: "PATCH",
      body: { path: draftPath },
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMode("view");
    load();
  }

  async function confirmStop() {
    if (!pendingStop || !stopName.trim()) return;
    setSaving(true);
    setError(null);
    const result = await apiRequest(
      `/api/admin/routes/${id}/stops`,
      "No se pudo guardar la parada",
      { method: "POST", body: { name: stopName, lat: pendingStop[0], lng: pendingStop[1] } },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPendingStop(null);
    setStopName("");
    load();
  }

  async function renameStop(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStop?.name.trim()) return;
    setSaving(true);
    setError(null);
    const result = await apiRequest(
      `/api/admin/stops/${editingStop.id}`,
      "No se pudo cambiar el nombre de la parada",
      { method: "PATCH", body: { name: editingStop.name } },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    // Se actualiza solo ese nombre: recargar todo borraría cambios sin guardar.
    const name = editingStop.name.trim();
    setRoute(
      (r) => r && { ...r, stops: r.stops.map((s) => (s.id === editingStop.id ? { ...s, name } : s)) },
    );
    setEditingStop(null);
  }

  async function deleteStop(stopId: string) {
    if (!confirm("¿Eliminar esta parada?")) return;
    setError(null);
    const result = await apiRequest(
      `/api/admin/stops/${stopId}`,
      "No se pudo eliminar la parada",
      { method: "DELETE" },
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    load();
  }

  async function deleteRoute() {
    if (!confirm(`¿Eliminar la ruta ${route?.code} y sus paradas? Esta acción no se puede deshacer.`)) return;
    setError(null);
    const result = await apiRequest(`/api/admin/routes/${id}`, "No se pudo eliminar la ruta", {
      method: "DELETE",
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/rutas");
  }

  if (loading) return <div className="p-8 text-sm text-slate-600">Cargando…</div>;
  if (!route) {
    return (
      <div className="p-8">
        <ErrorText>{error ?? "Ruta no encontrada"}</ErrorText>
      </div>
    );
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
        title={
          <span className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full"
              style={{ backgroundColor: route.color }}
            />
            {route.code} · {route.name}
          </span>
        }
        description={`${route.stops.length} ${
          route.stops.length === 1 ? "parada registrada" : "paradas registradas"
        }`}
        actions={
          route.canDelete && (
            <button onClick={deleteRoute} className={buttonClass("danger")}>
              Eliminar ruta
            </button>
          )
        }
      />

      {error && <ErrorText>{error}</ErrorText>}

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card title="Datos generales">
            <div className="space-y-4">
              <Field label="Nombre">
                <input
                  value={route.name}
                  onChange={(e) => setRoute({ ...route, name: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Descripción">
                <textarea
                  value={route.description ?? ""}
                  onChange={(e) => setRoute({ ...route, description: e.target.value })}
                  className={inputClass}
                  rows={2}
                />
              </Field>
              <Field label="Velocidad promedio (km/h)">
                <input
                  type="number"
                  value={route.avgSpeedKmh}
                  onChange={(e) => setRoute({ ...route, avgSpeedKmh: Number(e.target.value) })}
                  className={inputClass}
                />
              </Field>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="focus-ring h-4 w-4 accent-brand-700"
                  checked={route.active}
                  onChange={(e) => setRoute({ ...route, active: e.target.checked })}
                />
                Ruta activa (visible al público)
              </label>
              <button
                onClick={saveMeta}
                disabled={saving}
                className={buttonClass("primary", "md", "w-full")}
              >
                Guardar datos
              </button>
            </div>
          </Card>

          <Card title="Trazado">
            <div className="space-y-4">
              {mode !== "draw-path" ? (
                <button
                  onClick={() => {
                    setMode("draw-path");
                    setDraftPath(route.path);
                  }}
                  className={buttonClass("secondary", "sm", "w-full")}
                >
                  Redibujar trazado
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">
                    Haz clic en el mapa para agregar puntos. {draftPath.length} puntos.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDraftPath((p) => p.slice(0, -1))}
                      disabled={liveTrack.recording}
                      className={buttonClass("secondary", "sm", "flex-1")}
                    >
                      Deshacer
                    </button>
                    <button
                      onClick={() => setDraftPath([])}
                      disabled={liveTrack.recording}
                      className={buttonClass("secondary", "sm", "flex-1")}
                    >
                      Limpiar
                    </button>
                  </div>

                  <button
                    onClick={snapToRoads}
                    disabled={draftPath.length < 2 || liveTrack.recording || snapping}
                    className={buttonClass("accent", "sm", "w-full")}
                  >
                    {snapping ? "Ajustando al trazado real…" : "Ajustar a las calles"}
                  </button>

                  <LiveRecordControls
                    recording={liveTrack.recording}
                    error={liveTrack.error}
                    accuracyMeters={liveTrack.accuracyMeters}
                    distanceMeters={polylineLengthMeters(draftPath)}
                    pointCount={draftPath.length}
                    onStart={liveTrack.start}
                    onStop={liveTrack.stop}
                  />

                  <div className="flex gap-2">
                    <button
                      onClick={savePath}
                      disabled={saving || liveTrack.recording}
                      className={buttonClass("primary", "sm", "flex-1")}
                    >
                      Guardar trazado
                    </button>
                    <button
                      onClick={() => {
                        liveTrack.stop();
                        setMode("view");
                        setDraftPath(route.path);
                      }}
                      className={buttonClass("secondary", "sm", "flex-1")}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card title="Paradas">
            <div className="space-y-4">
              {mode !== "add-stop" ? (
                <button
                  onClick={() => setMode("add-stop")}
                  className={buttonClass("secondary", "sm", "w-full")}
                >
                  Agregar parada (clic en el mapa)
                </button>
              ) : (
                <div className="space-y-2">
                  {pendingStop ? (
                    <>
                      <p className="text-xs text-slate-600">
                        Nueva parada en {pendingStop[0].toFixed(5)}, {pendingStop[1].toFixed(5)}
                      </p>
                      <input
                        value={stopName}
                        onChange={(e) => setStopName(e.target.value)}
                        placeholder="Nombre de la parada"
                        aria-label="Nombre de la parada"
                        className={inputClass}
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={confirmStop}
                          disabled={saving || !stopName.trim()}
                          className={buttonClass("primary", "sm", "flex-1")}
                        >
                          Guardar parada
                        </button>
                        <button
                          onClick={() => setPendingStop(null)}
                          className={buttonClass("secondary", "sm", "flex-1")}
                        >
                          Cancelar
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-600">
                      Haz clic en el mapa para ubicar la parada.
                    </p>
                  )}
                  <button
                    onClick={() => {
                      setMode("view");
                      setPendingStop(null);
                    }}
                    className={buttonClass("secondary", "sm", "w-full")}
                  >
                    Terminar
                  </button>
                </div>
              )}

              <ul className="space-y-1 max-h-64 overflow-y-auto">
                {route.stops.map((s, i) => (
                  <li key={s.id} className="rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                    {editingStop?.id === s.id ? (
                      <form onSubmit={renameStop} className="space-y-2">
                        <input
                          value={editingStop.name}
                          onChange={(e) => setEditingStop({ id: s.id, name: e.target.value })}
                          onKeyDown={(e) => e.key === "Escape" && setEditingStop(null)}
                          aria-label="Nuevo nombre de la parada"
                          className={inputClass}
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={saving || !editingStop.name.trim()}
                            className={buttonClass("primary", "sm", "flex-1")}
                          >
                            Guardar nombre
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStop(null)}
                            className={buttonClass("secondary", "sm", "flex-1")}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 break-words">
                          <span className="mr-1.5 text-xs tabular-nums text-slate-500">{i + 1}.</span>
                          {s.name}
                        </span>
                        <span className="flex shrink-0 gap-1.5">
                          <button
                            onClick={() => setEditingStop({ id: s.id, name: s.name })}
                            aria-label={`Cambiar el nombre de ${s.name}`}
                            className={buttonClass("secondary", "sm")}
                          >
                            Renombrar
                          </button>
                          <button
                            onClick={() => deleteStop(s.id)}
                            aria-label={`Eliminar ${s.name}`}
                            className={buttonClass("danger", "sm")}
                          >
                            Eliminar
                          </button>
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </Card>

        </div>

        {/* En móvil el mapa va primero; en escritorio acompaña al desplazarse. */}
        <div className="order-first lg:sticky lg:top-8 lg:order-none lg:self-start">
          <LazyAdminMap
            path={mode === "draw-path" ? draftPath : route.path}
            pathColor={route.color}
            stops={route.stops}
            center={route.path[Math.floor(route.path.length / 2)]}
            onMapClick={
              mode === "draw-path" && !liveTrack.recording
                ? (p) => setDraftPath((prev) => [...prev, p])
                : mode === "add-stop"
                  ? (p) => setPendingStop(p)
                  : undefined
            }
            livePosition={
              mode === "draw-path" && liveTrack.recording
                ? (draftPath[draftPath.length - 1] ?? null)
                : null
            }
          />
        </div>
      </div>
    </div>
  );
}
