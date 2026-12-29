export const MIN_PASSWORD_LENGTH = 10;
// bcrypt ignora lo que pase de 72 bytes.
const MAX_PASSWORD_BYTES = 72;

/** Motivo por el que una contraseña no sirve, o null si es válida. */
export function passwordError(value: unknown): string | null {
  if (typeof value !== "string" || value.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
  }
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    return "La contraseña es demasiado larga";
  }
  return null;
}

/** Valida los datos de un operador nuevo. */
export function parseNewUser(
  body: unknown,
): { data: { name: string; email: string; password: string } } | { error: string } {
  const input = (body ?? {}) as { name?: unknown; email?: unknown; password?: unknown };
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!name || name.length > 100) return { error: "Escribe el nombre del operador" };
  if (!/^\S+@\S+$/.test(email) || email.length > 200) return { error: "El correo no es válido" };
  const problem = passwordError(input.password);
  if (problem) return { error: problem };
  return { data: { name, email, password: input.password as string } };
}
