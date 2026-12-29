import { NextResponse } from "next/server";
import { actor, logActivity } from "@/lib/activity";
import { SESSION_COOKIE } from "@/lib/auth";
import { getCurrentSession } from "@/lib/requireAuth";

export async function POST(req: Request) {
  // Aunque la base de datos no responda, la sesión se debe poder cerrar.
  const session = await getCurrentSession().catch(() => null);
  if (session) await logActivity(req, actor(session), "LOGOUT");

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
