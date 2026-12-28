import { createHmac } from "node:crypto";
import { prisma } from "../db";
import { getJwtSecret } from "../jwtSecret";

// Muchos teléfonos comparten la misma dirección de la operadora: el límite por
// persona es holgado y el diario protege el crédito de IA.
export const MESSAGES_PER_HOUR = 30;
export const MESSAGES_PER_DAY_TOTAL = 200;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

async function increment(key: string, expiresAt: Date): Promise<number> {
  const { count } = await prisma.chatUsage.upsert({
    where: { key },
    create: { key, count: 1, expiresAt },
    update: { count: { increment: 1 } },
  });
  return count;
}

/** Cuenta un mensaje. Devuelve el motivo si se pasó de algún límite, o null. */
export async function registerMessage(ip: string): Promise<string | null> {
  const now = Date.now();
  // Código irreversible: permite contar sin guardar la dirección IP.
  const person = createHmac("sha256", getJwtSecret()).update(ip).digest("hex").slice(0, 32);

  const hour = Math.floor(now / HOUR_MS);
  const personal = await increment(`h:${hour}:${person}`, new Date((hour + 1) * HOUR_MS));
  if (personal > MESSAGES_PER_HOUR) {
    return "Llegaste al límite de mensajes por ahora. Intenta más tarde o usa el buscador.";
  }

  const day = Math.floor(now / DAY_MS);
  const total = await increment(`d:${day}`, new Date((day + 1) * DAY_MS));
  if (total === 1) {
    await prisma.chatUsage.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  }
  if (total > MESSAGES_PER_DAY_TOTAL) {
    return "El asistente llegó a su límite de hoy. Puedes seguir usando el buscador.";
  }
  return null;
}
