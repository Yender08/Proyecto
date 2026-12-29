/** Si una sesión firmada en el segundo `iat` sigue valiendo para esa cuenta. */
export function isSessionCurrent(
  user: { active: boolean; sessionsValidFrom: Date | null },
  iat: number | undefined,
): boolean {
  if (!user.active) return false;
  if (!user.sessionsValidFrom) return true;
  // La firma solo guarda segundos enteros.
  return (iat ?? 0) >= Math.floor(user.sessionsValidFrom.getTime() / 1000);
}
