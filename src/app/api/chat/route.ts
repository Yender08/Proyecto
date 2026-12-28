import { NextResponse } from "next/server";
import { runAssistant } from "@/lib/chat/assistant";
import { parseChatInput } from "@/lib/chat/input";
import { registerMessage } from "@/lib/chat/limits";
import { ModelBusyError, createModelCaller, getProviderConfig } from "@/lib/chat/provider";
import { geocode } from "@/lib/geocode";
import { loadRoutesForPlanner } from "@/lib/routesForPlanner";
import { planTrip } from "@/lib/routing";

export const maxDuration = 60;

const UNAVAILABLE =
  "El asistente no está disponible en este momento. Puedes usar el buscador de la página.";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Evita que otras páginas usen el asistente (y su crédito) desde el navegador. */
function isSameSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!isSameSite(req)) return errorResponse("Origen no permitido", 403);

  const input = parseChatInput(await req.json().catch(() => null));
  if (!input) return errorResponse("El mensaje no es válido o es demasiado largo.", 400);

  const config = getProviderConfig(process.env, req.headers);
  if (!config) {
    console.error("[chat] Falta GEMINI_API_KEY o AI_GATEWAY_API_KEY");
    return errorResponse(UNAVAILABLE, 503);
  }

  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
    const limit = await registerMessage(ip);
    if (limit) return errorResponse(limit, 429);

    return NextResponse.json(
      await runAssistant(input.messages, input.location, {
        callModel: createModelCaller(config),
        loadRoutes: loadRoutesForPlanner,
        geocode,
        planTrip,
      }),
    );
  } catch (err) {
    console.error("[chat]", err);
    if (err instanceof ModelBusyError) {
      return errorResponse("El asistente tiene mucha demanda. Intenta de nuevo en un minuto.", 503);
    }
    return errorResponse(UNAVAILABLE, 502);
  }
}
