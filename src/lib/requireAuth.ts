import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { getSession, type SessionPayload } from "./auth";
import { prisma } from "./db";
import { isSessionCurrent } from "./sessionStatus";

/**
 * Sesión vigente con el nombre y el rol actuales. Se consulta la cuenta en cada
 * petición para que desactivarla o cambiar su contraseña tenga efecto inmediato.
 */
export async function getCurrentSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user || !isSessionCurrent(user, session.iat)) return null;
  return { sub: user.id, email: user.email, name: user.name, role: user.role };
}

/** Para páginas reservadas al rol Administrador. */
export async function requireAdminPage(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "ADMIN") redirect("/admin");
  return session;
}

export async function requireSession(): Promise<
  { session: SessionPayload } | { error: NextResponse }
> {
  const session = await getCurrentSession();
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
