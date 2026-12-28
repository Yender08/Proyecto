import type { Place } from "../geocode";

/**
 * Lugares muy buscados que el buscador de direcciones no reconoce por el nombre
 * que usa la gente. Para agregar uno: su ubicación y las palabras clave de cada
 * forma de llamarlo, sin tildes ni palabras de relleno (ver FILLER_WORDS).
 */
interface KnownPlace extends Place {
  names: string[];
}

const KNOWN_PLACES: KnownPlace[] = [
  {
    label: "Basílica de la Chinita",
    point: [10.64278, -71.61556],
    names: ["basilica", "basilica chinita", "basilica chiquinquira", "basilica rosario chiquinquira", "iglesia chinita", "chinita"],
  },
  {
    label: "Aeropuerto La Chinita",
    point: [10.55833, -71.72778],
    names: ["aeropuerto", "aeropuerto chinita", "chinita"],
  },
];

const FILLER_WORDS = new Set([
  "a", "al", "de", "del", "el", "la", "las", "los", "en",
  "nuestra", "senora", "virgen", "menor", "internacional", "maracaibo",
]);

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Lugares conocidos que coinciden; más de uno significa que el nombre es ambiguo. */
export function findKnownPlaces(query: string): Place[] {
  const key = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !FILLER_WORDS.has(word))
    .join(" ");
  return KNOWN_PLACES.filter((p) => p.names.includes(key)).map(({ label, point }) => ({
    label,
    point,
  }));
}
