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
  /** Modelo de repuesto para cuando el principal está saturado. */
  fallbackModel?: string;
}

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const TIMEOUT_MS = 20_000;
// Incluye lo que algunos modelos gastan en razonar antes de contestar.
const MAX_OUTPUT_TOKENS = 2000;
// Respuestas que suelen resolverse solas en segundos.
const BUSY_STATUS = new Set([429, 500, 502, 503, 504]);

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
      fallbackModel: "gemini-3.1-flash-lite",
    };
  }
  // Fuera de Vercel el encabezado lo podría escribir cualquiera: se ignora.
  const deploymentToken = env.VERCEL ? headers.get("x-vercel-oidc-token") : null;
  const apiKey = env.AI_GATEWAY_API_KEY || deploymentToken;
  if (!apiKey) return null;
  return { url: GATEWAY_URL, apiKey, model: env.CHAT_MODEL || "mistral/mistral-5-nano" };
}

/** El servicio de IA está saturado o se alcanzó su límite de uso. */
export class ModelBusyError extends Error {}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestModel(
  config: ProviderConfig,
  model: string,
  messages: ModelMessage[],
  tools: ToolDefinition[],
): Promise<ModelMessage> {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({ model, messages, tools, max_tokens: MAX_OUTPUT_TOKENS }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    const text = `El servicio de IA (${model}) respondió ${res.status}: ${detail}`;
    throw BUSY_STATUS.has(res.status) ? new ModelBusyError(text) : new Error(text);
  }
  const data = await res.json();
  const message = data?.choices?.[0]?.message;
  if (!message) throw new Error("El servicio de IA devolvió una respuesta vacía");
  // Se conserva completo: algunos modelos exigen recibir de vuelta campos
  // propios junto con sus llamadas a herramientas.
  return message as ModelMessage;
}

/**
 * Si el modelo está saturado se reintenta una vez y, si sigue igual, se prueba
 * el de respaldo. Los demás errores (clave inválida, por ejemplo) no se
 * reintentan: darían lo mismo.
 */
export function createModelCaller(config: ProviderConfig, retryDelayMs = 800): CallModel {
  const attempts = [config.model, config.model];
  if (config.fallbackModel && config.fallbackModel !== config.model) {
    attempts.push(config.fallbackModel);
  }
  return async (messages, tools) => {
    for (let i = 0; ; i++) {
      try {
        return await requestModel(config, attempts[i], messages, tools);
      } catch (err) {
        if (!(err instanceof ModelBusyError) || i === attempts.length - 1) throw err;
        console.warn(`[chat] ${err.message}`);
        await wait(retryDelayMs);
      }
    }
  };
}
