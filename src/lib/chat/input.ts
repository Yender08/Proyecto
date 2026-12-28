import type { Point } from "../geo";
import { MAX_MESSAGE_LENGTH, type ChatMessage } from "./types";

const MAX_HISTORY = 10;
const MAX_REPLY_LENGTH = 1500;

/** Valida lo que manda el navegador; null si no es una conversación válida. */
export function parseChatInput(
  body: unknown,
): { messages: ChatMessage[]; location: Point | null } | null {
  const { messages, location } = (body ?? {}) as { messages?: unknown; location?: unknown };
  if (!Array.isArray(messages)) return null;

  const parsed: ChatMessage[] = [];
  for (const m of messages.slice(-MAX_HISTORY)) {
    if (m?.role !== "user" && m?.role !== "assistant") return null;
    if (typeof m.content !== "string" || !m.content.trim()) return null;
    if (m.role === "user" && m.content.length > MAX_MESSAGE_LENGTH) return null;
    parsed.push({ role: m.role, content: m.content.slice(0, MAX_REPLY_LENGTH) });
  }
  // Algunos modelos exigen que la conversación empiece por la persona.
  while (parsed[0]?.role === "assistant") parsed.shift();
  if (parsed.at(-1)?.role !== "user") return null;

  const validLocation =
    Array.isArray(location) &&
    location.length === 2 &&
    location.every((n) => typeof n === "number" && Number.isFinite(n)) &&
    Math.abs(location[0]) <= 90 &&
    Math.abs(location[1]) <= 180;
  return { messages: parsed, location: validLocation ? (location as Point) : null };
}
