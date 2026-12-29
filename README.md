# Muévete Maracaibo

Plataforma web de movilidad urbana para el transporte público de Maracaibo. El
pasajero indica su origen y su destino y obtiene el viaje más rápido combinando
rutas de transporte, transbordos y tramos a pie. El personal de operación
mantiene la red desde un panel administrativo.

## Funciones

**Planificador público (`/`)**

- Origen y destino por dirección, tocando el mapa o con la ubicación actual.
- Itinerario con tiempos, distancias, transbordos y caminatas por calles reales.
- Posición del pasajero en vivo durante el viaje.
- Mapa claro u oscuro, con giro, adaptado al teléfono.
- Asistente con IA que responde preguntas y planifica viajes en lenguaje natural.

**Panel de operación (`/admin`)**

- Rutas: crear, editar, activar o desactivar. El trazado se dibuja en el mapa o
  se graba por GPS, y se puede ajustar a las calles.
- Paradas: agregar, renombrar y eliminar sobre el mapa de cada ruta. Al eliminar una ruta
  se eliminan también sus paradas.
- Usuarios: crear operadores, cambiarles la contraseña y desactivarlos.
- Actividad: inicios de sesión y cambios de cada persona, con fecha, IP y localidad
  aproximada. La localidad la calcula Vercel a partir de la IP; en tu PC no aparece.

| Acción | Administrador | Operador |
| --- | --- | --- |
| Crear y editar rutas y paradas | Sí | Sí |
| Renombrar y eliminar paradas | Sí | Sí |
| Eliminar rutas | Sí | No |
| Crear, activar y desactivar operadores | Sí | No |
| Ver la actividad del personal | Sí | No |

## Tecnologías

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Leaflet, Prisma 6 y PostgreSQL.

Servicios externos, sin clave: Nominatim (direcciones), OSRM (ajuste a calles),
FOSSGIS (caminatas) y Overpass (redomas y distribuidores).

## Instalación

Requiere Node.js 20.9 o superior y una base de datos PostgreSQL.

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea un archivo `.env` en la raíz:

   ```env
   DATABASE_URL="postgresql://usuario:clave@servidor:5432/basededatos"
   JWT_SECRET="una-clave-larga-y-aleatoria"
   ```

   Para generar `JWT_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. Crea las tablas y el primer administrador:

   ```bash
   npm run db:push
   npm run admin:create
   ```

4. Inicia la aplicación y abre <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Actualiza las tablas y compila para producción |
| `npm run start` | Sirve la versión compilada |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas automáticas |
| `npm run db:push` | Aplica `prisma/schema.prisma` a la base de datos |
| `npm run admin:create` | Crea un administrador o cambia su contraseña |
| `npm run db:reset` | **Borra** todas las rutas y paradas; conserva los usuarios |

`admin:create` y `db:reset` actúan sobre la base de datos de `DATABASE_URL`.
Comprueba cuál es antes de ejecutarlos.

## Asistente con IA

La IA solo entiende la pregunta y redacta la respuesta. Las rutas, paradas y
tiempos salen siempre de la base de datos y del planificador. Sin configurar, el
asistente avisa que no está disponible y el resto de la página funciona igual.

Elige **uno** de estos servicios y agrega su clave a `.env` (y a las variables de
entorno de Vercel para la página publicada):

| Variable | Servicio |
| --- | --- |
| `GEMINI_API_KEY` | Gemini, de Google. Si está definida, tiene prioridad |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway. Solo hace falta en tu PC: en Vercel el sitio se identifica solo |
| `CHAT_MODEL` | Opcional: otro modelo del servicio elegido |

Límites: 30 mensajes por hora por conexión y 200 al día en total. Se cambian en
`src/lib/chat/limits.ts`. Las conversaciones no se guardan; para contar los
mensajes se guarda un código irreversible en lugar de la dirección IP. El texto
del pasajero sí se envía al servicio de IA, y los lugares que menciona, a
Nominatim. La ubicación compartida no se envía a la IA.

## Publicación en Vercel

Define `DATABASE_URL` y `JWT_SECRET` en las variables de entorno del proyecto.
Sin `JWT_SECRET`, el planificador funciona, pero nadie puede entrar al panel.
