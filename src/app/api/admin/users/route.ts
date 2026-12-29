import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { actor, logActivity } from "@/lib/activity";
import { apiErrorResponse } from "@/lib/apiError";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAuth";
import { parseNewUser } from "@/lib/userInput";

/** Crea un operador. Los administradores se crean con `npm run admin:create`. */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const input = parseNewUser(await req.json().catch(() => null));
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
  const { name, email, password } = input.data;

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 12), role: "OPERATOR" },
    });
    await logActivity(req, actor(auth.session), "USER_CREATED", `${name} (${email})`);
    return NextResponse.json({ id: user.id }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err, { duplicate: "Ya existe un usuario con ese correo" });
  }
}
