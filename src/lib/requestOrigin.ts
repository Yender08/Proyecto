/** Dirección IP y localidad aproximada de quien hace la petición. */
export function getRequestOrigin(
  headers: Headers,
  env: Record<string, string | undefined> = process.env,
): { ip: string | null; location: string | null } {
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || null;
  // Fuera de Vercel estos encabezados los podría escribir cualquiera.
  if (!env.VERCEL) return { ip, location: null };

  const country = headers.get("x-vercel-ip-country");
  const parts = [decode(headers.get("x-vercel-ip-city")), country && countryName(country)];
  return { ip, location: parts.filter(Boolean).join(", ") || null };
}

function decode(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames("es", { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
