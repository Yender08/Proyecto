/**
 * Clave con la que se firman y verifican las sesiones. En producción es
 * obligatoria: con una clave conocida cualquiera podría fabricar una sesión de
 * administrador. Se lee al usarla, no al importar, para no romper el build.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta la variable de entorno JWT_SECRET");
  }
  return "dev-secret";
}
