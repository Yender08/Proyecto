/**
 * Crea un usuario administrador, o cambia la contraseña de uno existente.
 * Uso: npm run admin:create
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const MIN_PASSWORD_LENGTH = 10;

const prisma = new PrismaClient();

// Mientras se escribe la contraseña no se muestra en la terminal.
let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: Boolean(process.stdin.isTTY),
});
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  rl.setPrompt(question);
  rl.prompt();
  muted = hidden;
  const { value, done } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write("\n");
  if (done) throw new Error("Operación cancelada");
  return value;
}

function databaseHost(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? "").host;
  } catch {
    return "desconocida";
  }
}

async function main() {
  console.log(`Base de datos: ${databaseHost()}`);

  const email = (await ask("Correo: ")).trim().toLowerCase();
  if (!/^\S+@\S+$/.test(email)) throw new Error("El correo no es válido");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    const answer = await ask(
      "Ese usuario ya existe. ¿Cambiar su contraseña y hacerlo administrador? (s/n): ",
    );
    if (answer.trim().toLowerCase() !== "s") throw new Error("Operación cancelada");
  }

  const name = existing?.name ?? (await ask("Nombre: ")).trim();
  if (!name) throw new Error("El nombre es requerido");

  const password = await ask(`Contraseña (mínimo ${MIN_PASSWORD_LENGTH} caracteres): `, true);
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`);
  }
  if ((await ask("Repite la contraseña: ", true)) !== password) {
    throw new Error("Las contraseñas no coinciden");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: { email, name, passwordHash, role: "ADMIN" },
    update: { passwordHash, role: "ADMIN", active: true, sessionsValidFrom: new Date() },
  });
  console.log(`Listo: ${email} es administrador.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
