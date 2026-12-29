import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { signSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  if (!email || !password) {
    return NextResponse.json({ error: "Email y contraseña son requeridos" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await logActivity(req, user, "LOGIN_FAILED");
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 });
  }

  if (!user.active) {
    await logActivity(req, user, "LOGIN_FAILED", "Cuenta desactivada");
    return NextResponse.json(
      { error: "Tu cuenta está desactivada. Habla con un administrador." },
      { status: 403 }
    );
  }

  let token: string;
  try {
    token = signSession({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "El servidor no está configurado para iniciar sesión. Avisa al administrador." },
      { status: 500 }
    );
  }

  await logActivity(req, user, "LOGIN");

  const res = NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return res;
}
