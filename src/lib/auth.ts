import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { getJwtSecret } from "./jwtSecret";

export const SESSION_COOKIE = "mvb_session";

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: "ADMIN" | "OPERATOR";
  /** Segundo en que se firmó; lo agrega jsonwebtoken. */
  iat?: number;
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "12h" });
}

export function verifySession(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}
