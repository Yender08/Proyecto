import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import jwt from "jsonwebtoken";
import { signSession, verifySession, type SessionPayload } from "@/lib/auth";

const env = process.env as Record<string, string | undefined>;
const original = { secret: env.JWT_SECRET, nodeEnv: env.NODE_ENV };
const user: SessionPayload = { sub: "1", email: "a@b.c", name: "Ana", role: "OPERATOR" };

function setEnv(name: string, value: string | undefined) {
  if (value === undefined) delete env[name];
  else env[name] = value;
}
afterEach(() => {
  setEnv("JWT_SECRET", original.secret);
  setEnv("NODE_ENV", original.nodeEnv);
});

test("una sesión firmada se puede verificar y conserva el rol", () => {
  setEnv("JWT_SECRET", "clave-de-prueba");
  assert.equal(verifySession(signSession(user))?.role, "OPERATOR");
});

test("se rechaza una sesión firmada con otra clave", () => {
  setEnv("JWT_SECRET", "clave-de-prueba");
  assert.equal(verifySession(jwt.sign(user, "dev-secret")), null);
});

test("en producción no se firma ni se acepta nada sin JWT_SECRET", () => {
  setEnv("JWT_SECRET", undefined);
  setEnv("NODE_ENV", "production");
  assert.throws(() => signSession(user), /JWT_SECRET/);
  assert.equal(verifySession(jwt.sign(user, "dev-secret")), null);
});
