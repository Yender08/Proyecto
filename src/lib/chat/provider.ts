/**
 * Conexión con el modelo de IA. Todos los servicios admitidos hablan el mismo
 * formato (Chat Completions), así que cambiar de uno a otro es solo cambiar
 * variables de entorno:
 *
 * - GEMINI_API_KEY: usa Gemini directo.
 * - AI_GATEWAY_API_KEY: usa Vercel AI Gateway. En Vercel no hace falta
 *   definirla, el propio despliegue se identifica.
 * - CHAT_MODEL (opcional): otro modelo del servicio elegido.
 */

export interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface ModelMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ToolDefinition {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

export type CallModel = (
  messages: ModelMessage[],
  tools: ToolDefinition[],
) => Promise<ModelMessage>;

export interface ProviderConfig {
  url: string;
  apiKey: string;
  model: string;
}

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const TIMEOUT_MS = 20_000;
// Incluye lo que algunos modelos gastan en razonar antes de contestar.
const MAX_OUTPUT_TOKENS = 2000;

/** Servicio configurado, o null si no hay ninguna credencial disponible. */
export function getProviderConfig(
  env: Record<string, string | undefined>,
  headers: Headers,
): ProviderConfig | null {
  if (env.GEMINI_API_KEY) {
    return {
      url: GEMINI_URL,
      apiKey: env.GEMINI_API_KEY,
      model: env.CHAT_MODEL || "gemini-3.5-flash-lite",
    };
  }
  // Fuera de Vercel el encabezado lo podría escribir cualquiera: se ignora.
  const deploymentToken = env.VERCEL ? headers.get("x-vercel-oidc-token") : null;
  const apiKey = env.AI_GATEWAY_API_KEY || deploymentToken;
  if (!apiKey) return null;
  return { url: GATEWAY_URL, apiKey, model: env.CHAT_MODEL || "mistral/mistral-5-nano" };
}

export function createModelCaller(config: ProviderConfig): CallModel {
  return async (messages, tools) => {
    const res = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        tools,
        max_tokens: MAX_OUTPUT_TOKENS,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      throw new Error(`El servicio de IA respondió ${res.status}: ${detail}`);
    }
    const data = await res.json();
    const message = data?.choices?.[0]?.message;
    if (!message) throw new Error("El servicio de IA devolvió una respuesta vacía");
    // Se conserva completo: algunos modelos exigen recibir de vuelta campos
    // propios junto con sus llamadas a herramientas.
    return message as ModelMessage;
  };
}
