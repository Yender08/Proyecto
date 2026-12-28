import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { planTrip, type RouteForRouting } from "@/lib/routing";
import type { Point } from "@/lib/geo";

// Sin red: el ruteo peatonal se simula devolviendo la línea recta.
beforeEach(() => {
  mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const match = String(input).match(/\/driving\/([^?]+)/);
    if (!match) throw new Error(`Llamada de red inesperada: ${input}`);
    const coordinates = match[1].split(";").map((c) => c.split(",").map(Number));
    return Response.json({ code: "Ok", routes: [{ geometry: { coordinates } }] });
  });
});
afterEach(() => mock.restoreAll());

function route(id: string, path: Point[]): RouteForRouting {
  const stop = (p: Point, i: number) => ({ id: `${id}-${i}`, name: `${id} ${i}`, lat: p[0], lng: p[1] });
  return { id, code: id, name: id, color: "#000000", path, avgSpeedKmh: 18, stops: path.map(stop) };
}

const eastWest = route("R1", [
  [10.66, -71.66],
  [10.66, -71.64],
  [10.66, -71.62],
]);
const northSouth = route("R2", [
  [10.6601, -71.62],
  [10.64, -71.62],
  [10.62, -71.62],
]);
const rides = (legs: { kind: string; routeCode?: string }[]) =>
  legs.filter((l) => l.kind === "RIDE").map((l) => l.routeCode);

test("usa la ruta directa cuando une origen y destino", async () => {
  const result = await planTrip([eastWest, northSouth], [10.661, -71.66], [10.661, -71.62]);
  assert.ok(result);
  assert.deepEqual(rides(result.legs), ["R1"]);
  assert.equal(result.transfers, 0);
});

test("combina dos rutas con un transbordo", async () => {
  const result = await planTrip([eastWest, northSouth], [10.661, -71.66], [10.62, -71.621]);
  assert.ok(result);
  assert.deepEqual(rides(result.legs), ["R1", "R2"]);
  assert.equal(result.transfers, 1);
});

test("sin rutas cercanas propone caminar", async () => {
  const result = await planTrip([], [10.66, -71.66], [10.661, -71.66]);
  assert.ok(result);
  assert.deepEqual(rides(result.legs), []);
  assert.ok(result.totalWalkMeters > 100);
});

test("un viaje corto se camina aunque pase una ruta", async () => {
  const result = await planTrip([eastWest], [10.66, -71.64], [10.66, -71.6395]);
  assert.ok(result);
  assert.deepEqual(rides(result.legs), []);
});

test("sigue funcionando si el ruteo peatonal no responde", async () => {
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => {
    throw new Error("sin conexión");
  });
  const result = await planTrip([eastWest], [10.661, -71.66], [10.661, -71.62]);
  assert.ok(result);
  assert.deepEqual(rides(result.legs), ["R1"]);
});
