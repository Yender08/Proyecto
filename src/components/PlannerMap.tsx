"use client";

import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from "react-leaflet";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Point } from "@/lib/geo";
import type { ItineraryLeg } from "@/lib/routing";
import { useMapTheme } from "@/lib/useMapTheme";
import {
  DARK_ATTRIBUTION,
  DARK_BASE_TILE_URL,
  DARK_LABELS_TILE_URL,
  DARK_MAX_NATIVE_ZOOM,
  LIGHT_ATTRIBUTION,
  LIGHT_TILE_URL,
} from "@/lib/mapTiles";
import { ROTATABLE_MAP_OPTIONS } from "@/lib/leafletRotate";
import { mapControlClass } from "@/components/ui";
import { LocateIcon } from "@/components/icons";
import MapThemeToggle from "@/components/MapThemeToggle";
import MapRotationControls from "@/components/MapRotationControls";
import RoadPolyline from "@/components/RoadPolyline";

const MARACAIBO_CENTER: [number, number] = [10.6427, -71.6125];

// Filas de la columna de botones flotantes (tema, centrar, giro). Se corren
// hacia abajo lo que mida --map-overlay-top: en móvil la búsqueda flota sobre
// el mapa y los botones quedan justo debajo de ella.
const MAP_CONTROL_TOP = [
  "top-[calc(var(--map-overlay-top,0px)_+_0.75rem)]",
  "top-[calc(var(--map-overlay-top,0px)_+_3.75rem)]",
  "top-[calc(var(--map-overlay-top,0px)_+_6.75rem)]",
];

function pinIcon(color: string, label: string) {
  return L.divIcon({
    className: "planner-pin",
    html: `<div style="display:flex;flex-direction:column;align-items:center;width:60px;">
      <div style="width:14px;height:14px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 1px 4px rgba(0,0,0,.5);"></div>
      <div style="margin-top:2px;font-size:11px;font-weight:600;color:${color};background:white;padding:0 4px;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.3);">${label}</div>
    </div>`,
    iconSize: [60, 40],
    // El punto (14px) queda centrado horizontalmente en el div de 60px, con
    // su propio centro a 7px del borde superior: el ancla debe apuntar ahí,
    // no a la esquina, para que el pin coincida con la coordenada real.
    iconAnchor: [30, 7],
  });
}

// Punto azul con pulso para la posición en vivo del usuario. El ancla va al
// centro exacto del icono para que coincida con la coordenada reportada.
const userLocationIcon = L.divIcon({
  className: "user-location-marker",
  html: `<div class="user-location-pulse"></div><div class="user-location-dot"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export interface UserLocation {
  point: Point;
  accuracyMeters?: number;
}

/**
 * Botón para llevar la cámara a la ubicación del usuario. Solo mueve el mapa
 * cuando se toca: la posición en vivo nunca arrastra la cámara, así el
 * usuario puede explorar el mapa libremente mientras avanza.
 */
function RecenterButton({ point, dark }: { point: Point; dark: boolean }) {
  const map = useMap();
  const ref = useRef<HTMLButtonElement>(null);
  // Vive dentro del contenedor de Leaflet: sin esto el toque también llega
  // al mapa (y en modo selección fijaría el origen/destino ahí).
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => map.flyTo(point, Math.max(map.getZoom(), 16), { duration: 0.6 })}
      title="Centrar en mi ubicación"
      aria-label="Centrar en mi ubicación"
      className={`absolute ${MAP_CONTROL_TOP[1]} right-3 z-[1000] ${mapControlClass(dark)}`}
    >
      <LocateIcon />
    </button>
  );
}

function ClickHandler({ onClick }: { onClick: (p: Point) => void }) {
  useMapEvents({
    click(e) {
      onClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

/** Encuadra unos puntos cuando cambian, sin que los tapen los paneles de móvil. */
function FitPoints({ points }: { points: Point[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    const container = map.getContainer();
    // Los paneles flotantes terminan de acomodarse en el siguiente dibujado.
    const timer = setTimeout(() => {
      const styles = getComputedStyle(container);
      const overlay = (name: string) => parseFloat(styles.getPropertyValue(name)) || 0;
      map.fitBounds(L.latLngBounds(points), {
        paddingTopLeft: [48, overlay("--map-overlay-top") + 48],
        paddingBottomRight: [64, overlay("--map-overlay-bottom") + 64],
        maxZoom: 16,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [map, points]);
  return null;
}

export interface PlannerMapProps {
  origin?: Point | null;
  destination?: Point | null;
  legs?: ItineraryLeg[];
  onMapClick?: (point: Point) => void;
  userLocation?: UserLocation | null;
  /** Puntos que el mapa debe encuadrar; se vuelve a encuadrar al cambiar. */
  focus?: Point[] | null;
  heightClassName?: string;
  /** Borde y esquinas del marco del mapa (clases de Tailwind). */
  frameClassName?: string;
}

export default function PlannerMap({
  origin,
  destination,
  legs = [],
  onMapClick,
  userLocation,
  focus,
  heightClassName = "h-[70vh]",
  frameClassName = "rounded-xl border border-slate-200 shadow-sm",
}: PlannerMapProps) {
  const { dark, toggle } = useMapTheme();

  return (
    <div
      className={`planner-map relative w-full ${heightClassName} overflow-hidden ${frameClassName}`}
    >
      <MapThemeToggle dark={dark} onToggle={toggle} className={`${MAP_CONTROL_TOP[0]} right-3`} />
      <MapContainer
        center={origin ?? MARACAIBO_CENTER}
        zoom={13}
        scrollWheelZoom
        {...ROTATABLE_MAP_OPTIONS}
        style={{ height: "100%", width: "100%" }}
      >
        {dark ? (
          <>
            <TileLayer
              attribution={DARK_ATTRIBUTION}
              url={DARK_BASE_TILE_URL}
              maxNativeZoom={DARK_MAX_NATIVE_ZOOM}
            />
            <TileLayer attribution="" url={DARK_LABELS_TILE_URL} maxNativeZoom={DARK_MAX_NATIVE_ZOOM} />
          </>
        ) : (
          <TileLayer attribution={LIGHT_ATTRIBUTION} url={LIGHT_TILE_URL} />
        )}

        {onMapClick && <ClickHandler onClick={onMapClick} />}
        {focus && <FitPoints points={focus} />}

        {/* Solo se dibujan los tramos del itinerario calculado: ninguna otra
            ruta de la red se revela al público. */}
        {legs.map((leg, i) => (
          <RoadPolyline
            key={i}
            positions={leg.path}
            variant={leg.kind === "WALK" ? "walk" : "ride"}
            color={leg.kind === "WALK" ? "#f59e0b" : (leg.routeColor ?? "#2563eb")}
            casingColor={dark ? "#0f172a" : "#ffffff"}
          />
        ))}

        {origin && <Marker position={origin} icon={pinIcon("#125580", "Origen")} />}
        {destination && <Marker position={destination} icon={pinIcon("#dc2626", "Destino")} />}

        {userLocation && (
          <>
            {userLocation.accuracyMeters != null && userLocation.accuracyMeters > 0 && (
              <Circle
                center={userLocation.point}
                radius={userLocation.accuracyMeters}
                interactive={false}
                pathOptions={{ color: "#3b82f6", weight: 1, opacity: 0.4, fillOpacity: 0.12 }}
              />
            )}
            <Marker
              position={userLocation.point}
              icon={userLocationIcon}
              interactive={false}
              zIndexOffset={1000}
            />
            <RecenterButton point={userLocation.point} dark={dark} />
          </>
        )}

        {/* Debajo del botón de tema y, si está, del de centrar en mi ubicación. */}
        <MapRotationControls
          paths={legs.map((leg) => leg.path)}
          dark={dark}
          userPoint={userLocation?.point}
          className={`${userLocation ? MAP_CONTROL_TOP[2] : MAP_CONTROL_TOP[1]} right-3`}
        />
      </MapContainer>
    </div>
  );
}
