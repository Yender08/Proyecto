import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { apiErrorResponse } from "@/lib/apiError";
import { apiRequest } from "@/lib/apiClient";

afterEach(() => mock.restoreAll());

test("un código repetido responde 409 con un mensaje claro", async () => {
  const res = apiErrorResponse({ code: "P2002" }, { duplicate: "Ya existe R1" });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { error: "Ya existe R1" });
});

test("un registro que ya no existe responde 404", () => {
  assert.equal(apiErrorResponse({ code: "P2025" }).status, 404);
});

test("un error inesperado responde 500 sin revelar detalles", async () => {
  mock.method(console, "error", () => {});
  const res = apiErrorResponse(new Error("clave secreta"));
  assert.equal(res.status, 500);
  assert.doesNotMatch(JSON.stringify(await res.json()), /secreta/);
});

test("apiRequest entrega los datos de una respuesta correcta", async () => {
  mock.method(globalThis, "fetch", async () => Response.json({ id: 1 }));
  assert.deepEqual(await apiRequest("/x", "falló"), { ok: true, data: { id: 1 } });
});

test("apiRequest usa el mensaje del servidor o, si no hay, el de respaldo", async () => {
  mock.method(globalThis, "fetch", async () => Response.json({ error: "malo" }, { status: 400 }));
  assert.deepEqual(await apiRequest("/x", "falló"), { ok: false, error: "malo" });
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => new Response("", { status: 500 }));
  assert.deepEqual(await apiRequest("/x", "falló"), { ok: false, error: "falló" });
});

test("apiRequest avisa cuando no hay conexión", async () => {
  mock.method(globalThis, "fetch", async () => {
    throw new TypeError("fetch failed");
  });
  const result = await apiRequest("/x", "falló");
  assert.ok(!result.ok);
  assert.match(result.error, /conexión/);
});
