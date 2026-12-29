import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { actor, logActivity } from "@/lib/activity";
import { apiErrorResponse } from "@/lib/apiError";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAuth";
import { passwordError } from "@/lib/userInput";

/** Activa o desactiva un operador (`active`) o le cambia la contraseña (`password`). */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const changesPassword = body?.password !== undefined;
  if (!changesPassword && typeof body?.active !== "boolean") {
    return NextResponse.json({ error: "No hay ningún cambio que guardar" }, { status: 400 });
  }
  if (changesPassword) {
    const problem = passwordError(body.password);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    // Solo operadores: así nadie puede dejar el panel sin administradores.
    const user = await prisma.user.update({
      where: { id, role: "OPERATOR" },
      data: changesPassword
        ? { passwordHash: await bcrypt.hash(body.password, 12), sessionsValidFrom: new Date() }
        : { active: body.active, ...(!body.active && { sessionsValidFrom: new Date() }) },
    });
    const action = changesPassword ? "USER_PASSWORD" : user.active ? "USER_ENABLED" : "USER_DISABLED";
    await logActivity(req, actor(auth.session), action, `${user.name} (${user.email})`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, { notFound: "Ese operador ya no existe" });
  }
}
