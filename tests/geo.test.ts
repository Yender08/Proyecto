import assert from "node:assert/strict";
import { test } from "node:test";
import { haversineMeters, polylineLengthMeters, projectPointToPath, type Point } from "@/lib/geo";
import { formatDistance, formatDuration } from "@/lib/format";
import { isValidPath, isValidSpeed } from "@/lib/routeInput";
import { sortStopsAlongPath } from "@/lib/stopOrder";

const path: Point[] = [
  [10.64, -71.64],
  [10.64, -71.62],
  [10.64, -71.6],
];
const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no está cerca de ${expected}`);

test("un grado de latitud mide unos 111 km", () => {
  near(haversineMeters([10, -71], [11, -71]), 111_195, 100);
});

test("la longitud del trazado suma sus tramos", () => {
  near(
    polylineLengthMeters(path),
    haversineMeters(path[0], path[1]) + haversineMeters(path[1], path[2]),
    0.001,
  );
});

test("un punto se proyecta sobre el lugar correcto del trazado", () => {
  const { fraction, distanceMeters } = projectPointToPath(path, [10.641, -71.62]);
  near(fraction, 0.5, 0.01);
  near(distanceMeters, 111, 2);
});

test("las paradas siguen el sentido del trazado y se invierten con él", () => {
  const stops = [
    { name: "C", lat: 10.64, lng: -71.605 },
    { name: "A", lat: 10.64, lng: -71.635 },
    { name: "B", lat: 10.64, lng: -71.62 },
  ];
  const names = (p: Point[]) => sortStopsAlongPath(p, stops).map((s) => s.name);
  assert.deepEqual(names(path), ["A", "B", "C"]);
  assert.deepEqual(names([...path].reverse()), ["C", "B", "A"]);
});

test("solo se aceptan trazados con al menos 2 coordenadas válidas", () => {
  assert.ok(isValidPath(path));
  for (const bad of [null, [], [[10, -71]], [[10, "a"], [10, -71]], [[100, -71], [10, -71]]]) {
    assert.equal(isValidPath(bad), false, JSON.stringify(bad));
  }
});

test("la velocidad debe ser un número mayor que cero", () => {
  assert.ok(isValidSpeed(18));
  for (const bad of [0, -5, NaN, Infinity, "18", null]) assert.equal(isValidSpeed(bad), false);
});

test("tiempos y distancias se muestran en unidades legibles", () => {
  assert.equal(formatDuration(600), "10 min");
  assert.equal(formatDuration(3600), "1 h");
  assert.equal(formatDuration(5400), "1 h 30 min");
  assert.equal(formatDistance(850), "850 m");
  assert.equal(formatDistance(1530), "1.5 km");
});
