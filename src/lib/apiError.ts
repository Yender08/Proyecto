import { NextResponse } from "next/server";

/** Convierte un error de base de datos en una respuesta con un mensaje claro. */
export function apiErrorResponse(
  err: unknown,
  messages: { duplicate?: string; notFound?: string } = {},
): NextResponse {
  const code = (err as { code?: unknown } | null)?.code;
  if (code === "P2002") {
    return NextResponse.json(
      { error: messages.duplicate ?? "Ya existe un registro con esos datos" },
      { status: 409 },
    );
  }
  if (code === "P2025") {
    return NextResponse.json(
      { error: messages.notFound ?? "El registro ya no existe" },
      { status: 404 },
    );
  }
  console.error(err);
  return NextResponse.json(
    { error: "Ocurrió un error en el servidor. Intenta de nuevo." },
    { status: 500 },
  );
}
