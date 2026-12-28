"use client";

import { type CSSProperties, Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import LazyPlannerMap from "@/components/LazyPlannerMap";
import type { UserLocation } from "@/components/PlannerMap";
import LocationSearchInput from "@/components/LocationSearchInput";
import BrandMark from "@/components/BrandMark";
import ChatAssistant from "@/components/ChatAssistant";
import { ErrorText, buttonClass } from "@/components/ui";
import {
  AlertIcon,
  BusIcon,
  ChevronIcon,
  LocateIcon,
  StopIcon,
  WalkIcon,
} from "@/components/icons";
import { apiRequest } from "@/lib/apiClient";
import { formatDuration, formatDistance } from "@/lib/format";
import type { ChatTrip } from "@/lib/chat/types";
import type { Point } from "@/lib/geo";
import type { TripPlanResult } from "@/lib/routing";

type PickMode = "origin" | "destination" | null;

/** Punto de origen o destino, con el mismo color que su pin en el mapa. */
function EndpointDot({ kind }: { kind: "origin" | "destination" }) {
  return (
    <span
      aria-hidden="true"
      className={`h-2.5 w-2.5 shrink-0 rounded-full ${kind === "origin" ? "bg-brand-700" : "bg-red-600"}`}
    />
  );
}

function HomePlanner() {
  const searchParams = useSearchParams();

  const [origin, setOrigin] = useState<Point | null>(null);
  const [originLabel, setOriginLabel] = useState("");
  const [destination, setDestination] = useState<Point | null>(() => {
    const to = searchParams.get("to");
    if (!to) return null;
    const [lat, lng] = to.split(",").map(Number);
    return Number.isNaN(lat) || Number.isNaN(lng) ? null : [lat, lng];
  });
  const [destinationLabel, setDestinationLabel] = useState(() => {
    const to = searchParams.get("to");
    if (!to) return "";
    const [lat, lng] = to.split(",").map(Number);
    return Number.isNaN(lat) || Number.isNaN(lng) ? "" : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  });
  const [pickMode, setPickMode] = useState<PickMode>(null);

  const [result, setResult] = useState<TripPlanResult | null>(null);
  const [mapFocus, setMapFocus] = useState<Point[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const [liveLocation, setLiveLocation] = useState<UserLocation | null>(null);
  const [liveLocationError, setLiveLocationError] = useState<string | null>(null);

  // Móvil: con un itinerario en pantalla la búsqueda se pliega a una línea
  // (origen → destino) para dejar el mapa libre, y los pasos van en un panel
  // que se despliega desde abajo.
  const [editing, setEditing] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const collapsed = result != null && !editing;

  // Alto de lo que flota sobre el mapa en móvil, para correr debajo/encima
  // de ello los botones del mapa (tema, giro, zoom, atribución).
  const rootRef = useRef<HTMLDivElement>(null);
  const topOverlayRef = useRef<HTMLDivElement>(null);
  const bottomOverlayRef = useRef<HTMLDivElement>(null);
  const [overlayHeights, setOverlayHeights] = useState({ top: 0, bottom: 0 });
  const hasResult = result != null;
  useEffect(() => {
    const measure = () =>
      setOverlayHeights({
        top: topOverlayRef.current?.offsetHeight ?? 0,
        bottom: bottomOverlayRef.current?.offsetHeight ?? 0,
      });
    measure();
    const observer = new ResizeObserver(measure);
    if (topOverlayRef.current) observer.observe(topOverlayRef.current);
    if (bottomOverlayRef.current) observer.observe(bottomOverlayRef.current);
    return () => observer.disconnect();
  }, [hasResult]);
  const overlayVars = {
    "--map-overlay-top": `${overlayHeights.top}px`,
    "--map-overlay-bottom": `${overlayHeights.bottom}px`,
  } as CSSProperties;

  // Mientras hay un itinerario en pantalla se sigue la posición del usuario
  // en vivo (caminatas y tramos en ruta). Solo se dibuja el punto: la cámara
  // no lo persigue, así el mapa se puede explorar con libertad.
  const tracking = result != null;
  useEffect(() => {
    if (!tracking || !("geolocation" in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setLiveLocation({
          point: [pos.coords.latitude, pos.coords.longitude],
          accuracyMeters: pos.coords.accuracy,
        });
        setLiveLocationError(null);
      },
      (err) => {
        setLiveLocationError(
          err.code === err.PERMISSION_DENIED
            ? "Activa el permiso de ubicación para verte en el mapa durante el viaje."
            : "No se pudo actualizar tu ubicación en vivo.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
      setLiveLocation(null);
    };
  }, [tracking]);

  const noNearbyRoutes = result != null && result.legs.every((leg) => leg.kind === "WALK");

  function useMyLocation() {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: Point = [pos.coords.latitude, pos.coords.longitude];
        setOrigin(p);
        setOriginLabel("Mi ubicación actual");
        setLocating(false);
      },
      () => {
        setError("No se pudo obtener tu ubicación. Revisa los permisos del navegador.");
        setLocating(false);
      },
    );
  }

  function handleMapClick(point: Point) {
    if (pickMode === "origin") {
      setOrigin(point);
      setOriginLabel(`${point[0].toFixed(5)}, ${point[1].toFixed(5)}`);
      setPickMode(null);
    } else if (pickMode === "destination") {
      setDestination(point);
      setDestinationLabel(`${point[0].toFixed(5)}, ${point[1].toFixed(5)}`);
      setPickMode(null);
    }
  }

  async function planTrip() {
    if (!origin || !destination) {
      setError("Selecciona un origen y un destino");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    const url = `/api/trip-plan?fromLat=${origin[0]}&fromLng=${origin[1]}&toLat=${destination[0]}&toLng=${destination[1]}`;
    const response = await apiRequest<TripPlanResult>(
      url,
      "No se pudo calcular el viaje. Intenta de nuevo.",
    );
    setLoading(false);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setResult(response.data);
    setEditing(false);
    setSheetOpen(false);
  }

  /** Muestra en el mapa un viaje que calculó el asistente. */
  function showTrip(trip: ChatTrip) {
    setOrigin(trip.origin.point);
    setOriginLabel(trip.origin.label);
    setDestination(trip.destination.point);
    setDestinationLabel(trip.destination.label);
    setResult(trip.result);
    setMapFocus(trip.result.legs.flatMap((leg) => leg.path));
    setError(null);
    setPickMode(null);
    setEditing(false);
    setSheetOpen(false);
  }

  const pickLabel = pickMode === "origin" ? "origen" : "destino";

  return (
    <div
      ref={rootRef}
      style={overlayVars}
      className="planner-root relative h-[100dvh] overflow-hidden lg:h-full lg:grid lg:grid-cols-[400px_1fr]"
    >
      {/* En móvil este panel no ocupa sitio propio: la búsqueda flota arriba
          del mapa y el itinerario abajo. En escritorio es la columna lateral. */}
      <aside className="contents lg:order-1 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-slate-200 lg:bg-white">
        <div
          ref={topOverlayRef}
          className="absolute inset-x-0 top-0 z-[1110] px-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:static lg:p-6"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none">
            {pickMode ? (
              <div className="flex items-center justify-between gap-3 lg:hidden">
                <p className="text-sm text-slate-700">
                  Toca el mapa para fijar el <span className="font-semibold">{pickLabel}</span>
                </p>
                <button
                  onClick={() => setPickMode(null)}
                  className={buttonClass("secondary", "sm", "shrink-0")}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              collapsed && (
                <button
                  onClick={() => setEditing(true)}
                  className="focus-ring flex w-full items-center gap-3 rounded-lg text-left lg:hidden"
                >
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="flex items-center gap-2">
                      <EndpointDot kind="origin" />
                      <span className="truncate">{originLabel}</span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <EndpointDot kind="destination" />
                      <span className="truncate">{destinationLabel}</span>
                    </span>
                  </span>
                  <span className={buttonClass("secondary", "sm", "shrink-0")}>Cambiar</span>
                </button>
              )
            )}

            <div className={pickMode || collapsed ? "hidden lg:block" : ""}>
              <div className="mb-3 flex items-center justify-between lg:hidden">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-sm font-semibold text-slate-900"
                >
                  <BrandMark className="h-7 w-7" />
                  ¿Cómo llego?
                </Link>
                <div className="flex items-center gap-3">
                  {result && (
                    <button
                      onClick={() => setEditing(false)}
                      className="py-1.5 text-xs font-medium text-slate-600"
                    >
                      Ocultar
                    </button>
                  )}
                  <Link href="/admin/login" className="py-1.5 text-xs font-medium text-brand-700">
                    Panel operador
                  </Link>
                </div>
              </div>

              <div className="hidden lg:block lg:mb-6">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                  ¿Cómo llego?
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Indica tu origen y destino para encontrar la ruta más rápida en el sistema de
                  transporte.
                </p>
              </div>

              <div className="space-y-3 lg:space-y-5">
                <div>
                  <div className="mb-1.5 hidden items-center gap-2 text-xs font-medium text-slate-700 lg:flex">
                    <EndpointDot kind="origin" />
                    Origen
                  </div>
                  <LocationSearchInput
                    placeholder="Origen: dirección o punto de referencia"
                    value={originLabel}
                    onSelect={(p, label) => {
                      setOrigin(p);
                      setOriginLabel(label);
                    }}
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={useMyLocation}
                      disabled={locating}
                      className={buttonClass("secondary", "sm")}
                    >
                      <LocateIcon size={14} />
                      {locating ? "Localizando…" : "Usar mi ubicación"}
                    </button>
                    <button
                      onClick={() => setPickMode(pickMode === "origin" ? null : "origin")}
                      aria-pressed={pickMode === "origin"}
                      className={buttonClass(pickMode === "origin" ? "accent" : "secondary", "sm")}
                    >
                      <StopIcon size={14} />
                      {pickMode === "origin" ? "Toca el mapa…" : "Elegir en el mapa"}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 hidden items-center gap-2 text-xs font-medium text-slate-700 lg:flex">
                    <EndpointDot kind="destination" />
                    Destino
                  </div>
                  <LocationSearchInput
                    placeholder="Destino: dirección o punto de referencia"
                    value={destinationLabel}
                    onSelect={(p, label) => {
                      setDestination(p);
                      setDestinationLabel(label);
                    }}
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => setPickMode(pickMode === "destination" ? null : "destination")}
                      aria-pressed={pickMode === "destination"}
                      className={buttonClass(
                        pickMode === "destination" ? "accent" : "secondary",
                        "sm",
                      )}
                    >
                      <StopIcon size={14} />
                      {pickMode === "destination" ? "Toca el mapa…" : "Elegir en el mapa"}
                    </button>
                  </div>
                </div>

                <button
                  onClick={planTrip}
                  disabled={loading || !origin || !destination}
                  className={buttonClass("primary", "md", "w-full lg:min-h-11")}
                >
                  {loading ? "Buscando…" : "Buscar ruta más rápida"}
                </button>
                {error && <ErrorText>{error}</ErrorText>}
              </div>
            </div>
          </div>
        </div>

        {result && (
          <div
            ref={bottomOverlayRef}
            className="absolute inset-x-0 bottom-0 z-[1100] rounded-t-xl border-t border-slate-200 bg-white shadow-[0_-4px_16px_rgba(15,23,42,0.14)] pb-[env(safe-area-inset-bottom)] lg:static lg:rounded-none lg:shadow-none"
          >
            <button
              onClick={() => setSheetOpen((v) => !v)}
              aria-expanded={sheetOpen}
              aria-label={sheetOpen ? "Ocultar itinerario" : "Ver itinerario"}
              className="flex w-full justify-center pt-2 pb-1 lg:hidden"
            >
              <span className="h-1 w-10 rounded-full bg-slate-300" />
            </button>

            <div className="space-y-4 px-4 pb-4 lg:p-6">
              {tracking && liveLocationError && (
                <p className="text-xs text-amber-700 lg:hidden">{liveLocationError}</p>
              )}

              <button
                onClick={() => setSheetOpen((v) => !v)}
                className="focus-ring block w-full rounded-lg text-left lg:pointer-events-none"
                tabIndex={-1}
              >
                {noNearbyRoutes ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
                    <div className="flex items-start gap-2 text-sm font-semibold text-amber-900">
                      <AlertIcon size={17} className="mt-0.5 shrink-0" />
                      No hay rutas de transporte cerca de tu origen o destino
                    </div>
                    <div className="mt-1 text-xs text-amber-800">
                      Te mostramos la distancia caminando directo:{" "}
                      {formatDistance(result.totalWalkMeters)} (
                      {formatDuration(result.totalSeconds)})
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
                        {formatDuration(result.totalSeconds)}
                      </div>
                      <div className="mt-0.5 text-sm text-slate-600">
                        {formatDistance(result.totalWalkMeters)} caminando ·{" "}
                        {result.transfers === 0
                          ? "sin transbordos"
                          : `${result.transfers} transbordo${result.transfers > 1 ? "s" : ""}`}
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-700 lg:hidden">
                      {sheetOpen ? "Ocultar pasos" : "Ver pasos"}
                      <ChevronIcon size={16} className={sheetOpen ? "" : "rotate-180"} />
                    </span>
                  </div>
                )}
              </button>

              <ol
                className={`max-h-[45dvh] overflow-y-auto border-t border-slate-200 pt-4 lg:block lg:max-h-none lg:overflow-visible ${
                  sheetOpen ? "" : "hidden"
                }`}
              >
                {result.legs.map((leg, i) => (
                  <li key={i} className="group relative flex gap-3 pb-5 last:pb-0">
                    {/* Línea que une los pasos: punteada a pie, del color de la ruta en unidad. */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-9 bottom-1 left-[15px] group-last:hidden ${
                        leg.kind === "WALK"
                          ? "border-l-2 border-dotted border-slate-400"
                          : "w-0.5 rounded-full"
                      }`}
                      style={leg.kind === "WALK" ? undefined : { backgroundColor: leg.routeColor }}
                    />
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        leg.kind === "WALK" ? "bg-slate-100 text-slate-600" : "text-white"
                      }`}
                      style={leg.kind === "WALK" ? undefined : { backgroundColor: leg.routeColor }}
                    >
                      {leg.kind === "WALK" ? <WalkIcon /> : <BusIcon />}
                    </div>
                    <div className="min-w-0 flex-1 pt-1 text-sm text-slate-900">
                      {leg.kind === "WALK" ? (
                        <div>
                          Camina {formatDistance(leg.distanceMeters)} ({formatDuration(leg.seconds)}
                          )<div className="mt-0.5 text-xs text-slate-600">hasta {leg.toLabel}</div>
                        </div>
                      ) : (
                        <div>
                          <span className="font-semibold">
                            {leg.routeCode} · {leg.routeName}
                          </span>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {leg.informalBoarding
                              ? "Sube en cualquier punto de la vía"
                              : `Sube en ${leg.fromLabel}`}
                            {" → "}
                            {leg.toLabel}
                          </div>
                          <div className="mt-0.5 text-xs tabular-nums text-slate-500">
                            {formatDistance(leg.distanceMeters)} · {formatDuration(leg.seconds)}
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </aside>

      <div className="absolute inset-0 lg:relative lg:inset-auto lg:order-2 lg:min-w-0">
        <LazyPlannerMap
          origin={origin}
          destination={destination}
          legs={noNearbyRoutes ? undefined : result?.legs}
          onMapClick={pickMode ? handleMapClick : undefined}
          userLocation={liveLocation}
          focus={mapFocus}
          heightClassName="h-full"
          frameClassName=""
        />
        {tracking && liveLocationError && (
          <p className="absolute bottom-6 left-1/2 z-[1000] hidden -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 shadow-md lg:block">
            {liveLocationError}
          </p>
        )}
        {pickMode && (
          <p className="absolute top-3 left-1/2 z-[1000] hidden -translate-x-1/2 rounded-lg bg-brand-900 px-4 py-2.5 text-sm text-white shadow-md lg:block">
            Haz clic en el mapa para fijar el {pickLabel}
          </p>
        )}
      </div>

      <ChatAssistant onShowTrip={showTrip} />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="px-6 py-8 text-sm text-slate-500">Cargando…</div>}>
      <HomePlanner />
    </Suspense>
  );
}
