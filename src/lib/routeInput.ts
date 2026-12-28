import type { Point } from "./geo";

/** Comprueba que un trazado sea una lista de al menos 2 coordenadas válidas. */
export function isValidPath(value: unknown): value is Point[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        Number.isFinite(p[0]) &&
        Number.isFinite(p[1]) &&
        Math.abs(p[0]) <= 90 &&
        Math.abs(p[1]) <= 180,
    )
  );
}

/** La velocidad divide distancias en el planificador: debe ser mayor que cero. */
export function isValidSpeed(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
