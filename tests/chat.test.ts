import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { runAssistant, type AssistantDeps } from "@/lib/chat/assistant";
import { findKnownPlaces } from "@/lib/chat/knownPlaces";
import { parseChatInput } from "@/lib/chat/input";
import { ModelBusyError, createModelCaller, getProviderConfig, type ModelMessage } from "@/lib/chat/provider";
import type { RouteForRouting, TripPlanResult } from "@/lib/routing";

afterEach(() => mock.restoreAll());

const routes: RouteForRouting[] = [
  {
    id: "1",
    code: "R1",
    name: "Bella Vista",
    color: "#2563eb",
    path: [[10.66, -71.66], [10.66, -71.62]],
    avgSpeedKmh: 18,
    stops: [{ id: "s1", name: "Plaza República", lat: 10.66, lng: -71.62 }],
  },
];
const trip: TripPlanResult = {
  totalSeconds: 600,
  totalWalkMeters: 200,
  transfers: 0,
  legs: [
    {
      kind: "RIDE", distanceMeters: 3000, seconds: 500, fromLabel: "A", toLabel: "B",
      path: [[10.66, -71.66], [10.66, -71.62]], routeCode: "R1", routeName: "Bella Vista",
    },
  ],
};
const toolCall = (name: string, args: unknown): ModelMessage => ({
  role: "assistant",
  content: null,
  tool_calls: [{ id: "c1", type: "function", function: { name, arguments: JSON.stringify(args) } }],
});

/** Asistente con un modelo simulado que contesta en orden lo que se le dé. */
function setup(answers: (ModelMessage | Error)[], overrides: Partial<AssistantDeps> = {}) {
  const seen: ModelMessage[][] = [];
  const planned: unknown[][] = [];
  const deps: AssistantDeps = {
    callModel: async (messages) => {
      seen.push([...messages]);
      const answer = answers[seen.length - 1] ?? answers[answers.length - 1];
      if (answer instanceof Error) throw answer;
      return answer;
    },
    loadRoutes: async () => routes,
    geocode: async (q) => (q === "Nada" ? [] : [{ label: q, point: [10.65, -71.65] }]),
    planTrip: async (...args) => {
      planned.push(args.slice(1));
      return trip;
    },
    ...overrides,
  };
  return { deps, seen, planned };
}
const ask = (content: string) => [{ role: "user" as const, content }];
const toolOutput = (seen: ModelMessage[][]) => seen.at(-1)!.at(-1)!.content!;

test("planifica con el planificador real y reconoce las paradas por su nombre", async () => {
  const { deps, seen, planned } = setup([
    toolCall("plan_trip", { origin: "La Limpia", destination: "plaza republica" }),
    { role: "assistant", content: "Toma la **R1**." },
  ]);
  const reply = await runAssistant(ask("¿cómo llego?"), null, deps);
  assert.equal(reply.reply, "Toma la R1.");
  assert.equal(reply.trip?.result, trip);
  assert.equal(reply.trip?.destination.label, "Plaza República");
  assert.deepEqual(planned, [[[10.65, -71.65], [10.66, -71.62]]]);
  assert.match(toolOutput(seen), /10 min/);
});

test("pide la ubicación si hace falta y nunca se la manda a la IA", async () => {
  const answers = [
    toolCall("plan_trip", { origin: "MI_UBICACION", destination: "La Limpia" }),
    { role: "assistant" as const, content: "Listo." },
  ];
  const without = setup(answers);
  const first = await runAssistant(ask("desde aquí"), null, without.deps);
  assert.equal(first.needsLocation, true);
  assert.equal(first.trip, undefined);
  assert.equal(without.planned.length, 0);

  const shared = setup(answers);
  const second = await runAssistant(ask("desde aquí"), [10.612345, -71.654321], shared.deps);
  assert.ok(second.trip);
  assert.doesNotMatch(JSON.stringify(shared.seen), /612345|654321/);
});

test("avisa a la IA cuando no se encuentra un lugar", async () => {
  const { deps, seen } = setup([
    toolCall("plan_trip", { origin: "La Limpia", destination: "Nada" }),
    { role: "assistant", content: "No lo encontré." },
  ]);
  const reply = await runAssistant(ask("a Nada"), null, deps);
  assert.equal(reply.trip, undefined);
  assert.match(toolOutput(seen), /No se encontró el destino/);
});

test("puede reintentar con el nombre completo y mostrar ese viaje", async () => {
  const { deps } = setup([
    toolCall("plan_trip", { origin: "La Limpia", destination: "Nada" }),
    toolCall("plan_trip", { origin: "La Limpia", destination: "Nombre completo" }),
    { role: "assistant", content: "Listo." },
  ]);
  const reply = await runAssistant(ask("a Nada"), null, deps);
  assert.equal(reply.trip?.destination.label, "Nombre completo");
});

test("reconoce la basílica y el aeropuerto, y pregunta si solo dicen La Chinita", async () => {
  const labels = (q: string) => findKnownPlaces(q).map((p) => p.label);
  assert.deepEqual(labels("la basílica"), ["Basílica de la Chinita"]);
  assert.deepEqual(labels("Basílica de Nuestra Señora de Chiquinquirá"), ["Basílica de la Chinita"]);
  assert.deepEqual(labels("Aeropuerto Internacional La Chinita"), ["Aeropuerto La Chinita"]);
  assert.deepEqual(labels("Avenida Aeropuerto"), []);

  const { deps, seen, planned } = setup([
    toolCall("plan_trip", { origin: "La Limpia", destination: "La Chinita" }),
    { role: "assistant", content: "¿Cuál de las dos?" },
  ]);
  await runAssistant(ask("a la chinita"), null, deps);
  assert.match(toolOutput(seen), /Basílica de la Chinita o Aeropuerto La Chinita/);
  assert.equal(planned.length, 0);
});

test("no muestra un viaje solo a pie si queda muy lejos", async () => {
  const walkOnly = async (meters: number) => {
    const { deps } = setup(
      [
        toolCall("plan_trip", { origin: "La Limpia", destination: "aeropuerto" }),
        { role: "assistant", content: "No hay ruta." },
      ],
      {
        planTrip: async () => ({
          totalSeconds: meters, totalWalkMeters: meters, transfers: 0,
          legs: [{ kind: "WALK", distanceMeters: meters, seconds: meters, fromLabel: "A", toLabel: "B", path: [] }],
        }),
      },
    );
    return runAssistant(ask("al aeropuerto"), null, deps);
  };
  assert.equal((await walkOnly(17_700)).trip, undefined);
  assert.ok((await walkOnly(800)).trip);
});

test("lista las rutas sin revelar su geometría", async () => {
  const { deps, seen } = setup([
    toolCall("list_routes", {}),
    { role: "assistant", content: "Hay una ruta." },
  ]);
  await runAssistant(ask("¿qué rutas hay?"), null, deps);
  assert.match(toolOutput(seen), /Bella Vista.*Plaza República/);
  assert.doesNotMatch(toolOutput(seen), /71\.6/);
});

test("si la IA falla al redactar, conserva el viaje ya calculado", async () => {
  mock.method(console, "error", () => {});
  const plan = toolCall("plan_trip", { origin: "La Limpia", destination: "Plaza República" });
  const reply = await runAssistant(ask("viaje"), null, setup([plan, new Error("caído")]).deps);
  assert.ok(reply.trip);
  await assert.rejects(runAssistant(ask("hola"), null, setup([new Error("caído")]).deps));
});

test("no se queda llamando herramientas sin fin", async () => {
  const { deps, seen } = setup([toolCall("list_routes", {})]);
  const reply = await runAssistant(ask("hola"), null, deps);
  assert.equal(seen.length, 5);
  assert.match(reply.reply, /No pude completar/);
});

test("valida la conversación que llega del navegador", () => {
  assert.equal(parseChatInput(null), null);
  assert.equal(parseChatInput({ messages: [] }), null);
  assert.equal(parseChatInput({ messages: [{ role: "system", content: "x" }] }), null);
  assert.equal(parseChatInput({ messages: ask("a".repeat(501)) }), null);
  assert.equal(parseChatInput({ messages: ask("hola"), location: [999, 0] })?.location, null);
  assert.deepEqual(parseChatInput({ messages: ask("hola"), location: [10.6, -71.6] }), {
    messages: ask("hola"),
    location: [10.6, -71.6],
  });
});

test("elige el servicio de IA según las variables de entorno", () => {
  const headers = new Headers({ "x-vercel-oidc-token": "despliegue" });
  assert.equal(getProviderConfig({}, headers), null, "fuera de Vercel se ignora el encabezado");
  assert.equal(getProviderConfig({ VERCEL: "1" }, headers)?.apiKey, "despliegue");
  const gemini = getProviderConfig({ GEMINI_API_KEY: "g", AI_GATEWAY_API_KEY: "v" }, headers);
  assert.match(gemini!.url, /googleapis/);
  assert.equal(getProviderConfig({ GEMINI_API_KEY: "g", CHAT_MODEL: "otro" }, headers)?.model, "otro");
});

test("un error del servicio de IA no revela la clave", async () => {
  mock.method(globalThis, "fetch", async () => new Response("sin crédito", { status: 402 }));
  const call = createModelCaller({ url: "https://x.test", apiKey: "secreta", model: "m" });
  await assert.rejects(call([], []), (e: Error) => /402/.test(e.message) && !/secreta/.test(e.message));
});

test("si el modelo está saturado reintenta y luego usa el de respaldo", async () => {
  mock.method(console, "warn", () => {});
  const config = { url: "https://x.test", apiKey: "k", model: "principal", fallbackModel: "respaldo" };
  const run = async (statuses: number[]) => {
    const models: string[] = [];
    mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
      models.push(JSON.parse(String(init.body)).model);
      const status = statuses[models.length - 1];
      return status === 200
        ? Response.json({ choices: [{ message: { role: "assistant", content: "ok" } }] })
        : new Response("", { status });
    });
    const result = await createModelCaller(config, 0)([], []).catch((e: Error) => e);
    return { models, result };
  };

  assert.deepEqual((await run([503, 200])).models, ["principal", "principal"]);
  const fallback = await run([503, 503, 200]);
  assert.deepEqual(fallback.models, ["principal", "principal", "respaldo"]);
  assert.equal((fallback.result as ModelMessage).content, "ok");
  assert.ok((await run([503, 503, 503])).result instanceof ModelBusyError);
  assert.equal((await run([401, 200])).models.length, 1, "una clave inválida no se reintenta");
});
