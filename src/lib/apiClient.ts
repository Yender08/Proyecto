export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Llama a la API desde el navegador sin lanzar excepciones: si no hay conexión
 * o el servidor responde con error, devuelve un mensaje listo para mostrar.
 */
export async function apiRequest<T = unknown>(
  url: string,
  fallbackError: string,
  options: { method?: string; body?: unknown } = {},
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: options.method,
      ...(options.body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options.body),
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: data?.error ?? fallbackError };
    if (data === null) return { ok: false, error: fallbackError };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "No hay conexión con el servidor. Revisa tu internet e intenta de nuevo." };
  }
}
