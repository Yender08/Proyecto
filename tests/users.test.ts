import assert from "node:assert/strict";
import { test } from "node:test";
import { describeRouteChanges } from "@/lib/activityTypes";
import { getRequestOrigin } from "@/lib/requestOrigin";
import { isSessionCurrent } from "@/lib/sessionStatus";
import { parseNewUser } from "@/lib/userInput";

test("valida los datos de un operador y normaliza su correo", () => {
  const valid = { name: " Ana ", email: " Ana@Correo.com ", password: "0123456789" };
  assert.deepEqual(parseNewUser(valid), {
    data: { name: "Ana", email: "ana@correo.com", password: "0123456789" },
  });
  for (const bad of [null, { ...valid, name: "" }, { ...valid, email: "ana" }, { ...valid, password: "corta" }]) {
    assert.ok("error" in parseNewUser(bad));
  }
});

test("una cuenta desactivada o con otra contraseña pierde sus sesiones", () => {
  const changed = new Date(1_000_500);
  assert.equal(isSessionCurrent({ active: true, sessionsValidFrom: null }, 1), true);
  assert.equal(isSessionCurrent({ active: false, sessionsValidFrom: null }, 1), false);
  assert.equal(isSessionCurrent({ active: true, sessionsValidFrom: changed }, 999), false);
  assert.equal(isSessionCurrent({ active: true, sessionsValidFrom: changed }, 1000), true);
});

test("la localidad solo se acepta cuando la informa Vercel", () => {
  const headers = new Headers({
    "x-forwarded-for": "190.1.2.3, 10.0.0.1",
    "x-vercel-ip-city": "San%20Crist%C3%B3bal",
    "x-vercel-ip-country": "VE",
  });
  assert.deepEqual(getRequestOrigin(headers, { VERCEL: "1" }), {
    ip: "190.1.2.3",
    location: "San Cristóbal, Venezuela",
  });
  assert.equal(getRequestOrigin(headers, {}).location, null);
});

test("describe solo lo que cambió en una ruta", () => {
  const route = { name: "A", description: null, color: "#fff", avgSpeedKmh: 18, active: true, path: [[1, 2]] };
  assert.equal(describeRouteChanges(route, { ...route, description: "" }), null);
  assert.equal(
    describeRouteChanges(route, { ...route, avgSpeedKmh: 25, active: false }),
    "velocidad: 18 → 25 km/h; la desactivó",
  );
});
