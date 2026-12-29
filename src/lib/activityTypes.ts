import type { Tone } from "@/components/ui";

/** Acciones que se registran, con el texto y el color que se muestran. */
export const ACTIONS = {
  LOGIN: { label: "Inició sesión", tone: "success" },
  LOGIN_FAILED: { label: "Intento fallido", tone: "danger" },
  LOGOUT: { label: "Cerró sesión", tone: "neutral" },
  ROUTE_CREATED: { label: "Creó una ruta", tone: "success" },
  ROUTE_UPDATED: { label: "Editó una ruta", tone: "warning" },
  ROUTE_DELETED: { label: "Eliminó una ruta", tone: "danger" },
  STOP_CREATED: { label: "Agregó una parada", tone: "success" },
  STOP_RENAMED: { label: "Renombró una parada", tone: "warning" },
  STOP_DELETED: { label: "Eliminó una parada", tone: "danger" },
  USER_CREATED: { label: "Creó un operador", tone: "success" },
  USER_ENABLED: { label: "Activó un operador", tone: "success" },
  USER_DISABLED: { label: "Desactivó un operador", tone: "danger" },
  USER_PASSWORD: { label: "Cambió una contraseña", tone: "warning" },
} satisfies Record<string, { label: string; tone: Tone }>;

export type ActionType = keyof typeof ACTIONS;

export const SESSION_ACTIONS: ActionType[] = ["LOGIN", "LOGIN_FAILED", "LOGOUT"];

interface RouteFields {
  name: string;
  description: string | null;
  color: string;
  avgSpeedKmh: number;
  active: boolean;
  path: unknown;
}

/** Resume qué cambió en una ruta; null si se guardó sin cambios. */
export function describeRouteChanges(before: RouteFields, after: RouteFields): string | null {
  const changes: string[] = [];
  if (before.name !== after.name) changes.push(`nombre: ${before.name} → ${after.name}`);
  if ((before.description ?? "") !== (after.description ?? "")) changes.push("descripción");
  if (before.color !== after.color) changes.push("color");
  if (before.avgSpeedKmh !== after.avgSpeedKmh) {
    changes.push(`velocidad: ${before.avgSpeedKmh} → ${after.avgSpeedKmh} km/h`);
  }
  if (before.active !== after.active) changes.push(after.active ? "la activó" : "la desactivó");
  if (JSON.stringify(before.path) !== JSON.stringify(after.path)) changes.push("trazado");
  return changes.length > 0 ? changes.join("; ") : null;
}
