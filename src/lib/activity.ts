import type { ActionType } from "./activityTypes";
import { prisma } from "./db";
import { getRequestOrigin } from "./requestOrigin";

/**
 * Anota una acción del panel. Si falla solo se avisa en los registros del
 * servidor: la acción ya se hizo y no debe mostrarse como un error.
 */
export async function logActivity(
  req: Request,
  user: { id: string; name: string; email: string },
  action: ActionType,
  detail?: string,
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        action,
        detail,
        ...getRequestOrigin(req.headers),
      },
    });
  } catch (err) {
    console.error("[actividad]", err);
  }
}

/** Usuario de una sesión, con la forma que espera `logActivity`. */
export function actor(session: { sub: string; name: string; email: string }) {
  return { id: session.sub, name: session.name, email: session.email };
}
