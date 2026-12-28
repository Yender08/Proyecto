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

**Panel de operación (`/admin`)**

- Rutas: crear, editar, activar o desactivar. El trazado se dibuja en el mapa o
  se graba por GPS, y se puede ajustar a las calles.
- Paradas: agregar y eliminar sobre el mapa de cada ruta. Al eliminar una ruta
  se eliminan también sus paradas.

| Acción | Administrador | Operador |
| --- | --- | --- |
| Crear y editar rutas y paradas | Sí | Sí |
| Eliminar paradas | Sí | Sí |
| Eliminar rutas | Sí | No |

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

## Publicación en Vercel

Define `DATABASE_URL` y `JWT_SECRET` en las variables de entorno del proyecto.
Sin `JWT_SECRET`, el planificador funciona, pero nadie puede entrar al panel.
