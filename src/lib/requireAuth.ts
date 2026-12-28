import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "./auth";

export async function requireSession(): Promise<
  { session: SessionPayload } | { error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Tu sesión expiró. Vuelve a iniciar sesión." }, { status: 401 }) };
  }
  return { session };
}

/** Para acciones reservadas al rol Administrador. */
export async function requireAdmin(): ReturnType<typeof requireSession> {
  const auth = await requireSession();
  if ("error" in auth) return auth;
  if (auth.session.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { error: "Solo un administrador puede hacer esto." },
        { status: 403 },
      ),
    };
  }
  return auth;
}
