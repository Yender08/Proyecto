import type { Point } from "./geo";

// Caja delimitadora aproximada de Maracaibo, para acotar la búsqueda de
// direcciones. Al oeste llega hasta el aeropuerto.
export const MARACAIBO_VIEWBOX = "-71.76,10.75,-71.54,10.53";

export interface Place {
  label: string;
  point: Point;
}

const TIMEOUT_MS = 6000;

/**
 * Busca un lugar de Maracaibo desde el servidor. Devuelve una lista vacía si
 * no existe y lanza un error si el servicio no responde: no es lo mismo.
 */
export async function geocode(query: string): Promise<Place[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    format: "json",
    q: query,
    viewbox: MARACAIBO_VIEWBOX,
    bounded: "1",
    limit: "3",
    "accept-language": "es",
  }).toString();

  const res = await fetch(url, {
    headers: {
      "User-Agent": "MaracaiboMovilidad/1.0 (+https://maracaibo-movilidad.vercel.app)",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`);

  const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
  return data.map((d) => ({
    // La dirección completa es muy larga para el chat: basta con el comienzo.
    label: d.display_name.split(",").slice(0, 2).join(",").trim(),
    point: [Number(d.lat), Number(d.lon)],
  }));
}
