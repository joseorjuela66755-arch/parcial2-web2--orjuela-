# Biblioteca · Parcial 2 (Programación Web 2)

API de préstamos de una biblioteca que evoluciona de monolito a **microservicios**: autenticación con **JWT** y roles,
portadas con **Multer**, notificaciones en tiempo real con **Socket.IO**, un microservicio de **multas**, un **API Gateway**,
caché con **Redis** y todo orquestado con **Docker Compose**.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Runtime | Node.js 22.18+ (ES Modules) |
| API | Express 5, express-validator, morgan |
| Persistencia | PostgreSQL 16, Prisma 7.10 (`@prisma/adapter-pg`) |
| Seguridad | jsonwebtoken (JWT: `sub` + `rol`), bcrypt |
| Archivos | Multer (solo imágenes, máx. 1 MB) |
| Tiempo real | Socket.IO 4 (salas `socio:<id>` y `bibliotecarios`) |
| Caché | Redis 7 (`redis` v6, TTL 60 s) |
| Gateway | http-proxy-middleware 3 (HTTP + WebSocket) |
| Infraestructura | Docker, Docker Compose (healthchecks y volúmenes) |

## Arquitectura

```
                 ┌──────────────────────── red interna de Docker ────────────────────────┐
cliente ──:4000──► gateway ──/api /portadas /socket.io──► core :4001 ──► db (PostgreSQL)  │
                 │   │  /multas → 404                      │   │  └────► cache (Redis)     │
                 │   └── /salud consulta core y multas     │   └─ x-token-interno ─► multas :4002
                 └───────────────────────────────────────────────────────────────────────┘
```

Solo el gateway publica puerto. `multas` no es accesible desde afuera y además exige el header `x-token-interno`.

## Cómo levantarlo (desde un clon limpio)

Requisitos: **Docker Desktop abierto** y los puertos 4000 libre.

```bash
git clone https://github.com/joseorjuela66755-arch/parcial2-web2--orjuela-.git
cd parcial2-web2--orjuela-
docker compose up -d --build
docker compose ps          # espera a que los 5 servicios estén "healthy"
curl http://localhost:4000/salud
# {"gateway":"ok","core":"ok","multas":"ok"}
```

Al arrancar, el core aplica las migraciones (`prisma migrate deploy`) y siembra la base (`prisma db seed`).
Para no resembrar en cada reinicio: `SEMBRAR=false docker compose up -d`.

Opcional: copia `.env.example` a `.env` y cambia `JWT_SECRET` y `TOKEN_INTERNO`; compose los toma de ahí.

Apagar: `docker compose down` (conserva datos) · `docker compose down -v` (borra base y portadas).

### Usuarios de prueba (contraseña `Biblio123!`)

| id | Nombre | Email | Rol |
|---|---|---|---|
| 1 | Laura Gómez | laura@ucaldas.edu.co | SOCIO |
| 2 | Andrés Ríos | andres@ucaldas.edu.co | SOCIO |
| 3 | Sofía Marín | sofia@ucaldas.edu.co | SOCIO (3 préstamos **vencidos**) |
| 4 | Marta Salazar | marta@ucaldas.edu.co | BIBLIOTECARIO |

### Prueba rápida

```bash
# Login → token
TOKEN=$(curl -s -X POST localhost:4000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"marta@ucaldas.edu.co","password":"Biblio123!"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# Devolver un préstamo vencido de Sofía → genera multa
curl -X PATCH localhost:4000/api/prestamos/1/devolucion -H "Authorization: Bearer $TOKEN"

# Subir portada
curl -X POST localhost:4000/api/libros/1/portada -H "Authorization: Bearer $TOKEN" -F "portada=@portada.png"

# Tiempo real (en otra terminal, requiere npm install en la raíz)
node escuchar.mjs marta@ucaldas.edu.co Biblio123!
```

### Desarrollo sin Docker (opcional)

```bash
docker compose up -d db cache        # o tus propios Postgres (5433) y Redis (6379)
cp .env.example .env && npm install
npx prisma migrate deploy && npx prisma db seed
npm run dev                                                    # core   :4001
cd servicios/multas  && cp .env.example .env && npm i && npm run dev   # multas :4002
cd servicios/gateway && cp .env.example .env && npm i && npm run dev   # gateway :4000
```

> Para esta modalidad publica el puerto de la base en `docker-compose.yml` (`ports: ["5433:5432"]` en `db`).

## Política de acceso

| Método | Ruta | Acceso | Notas |
|---|---|---|---|
| POST | `/api/auth/registro` | Público | Siempre crea `SOCIO` (el `rol` del body se ignora) |
| POST | `/api/auth/login` | Público | Devuelve `{ token, socio }` |
| GET | `/api/libros` | Público | `?buscar=&disponibles=&pagina=&porPagina=` |
| GET | `/api/libros/:id` | Público | |
| POST | `/api/libros` | BIBLIOTECARIO | |
| POST | `/api/libros/:id/portada` | BIBLIOTECARIO | `multipart/form-data`, campo `portada`, imagen ≤ 1 MB |
| GET | `/portadas/:archivo` | Público | Archivos estáticos |
| POST | `/api/prestamos` | Autenticado | `socioId` sale del token; el del body se ignora |
| GET | `/api/prestamos/mios` | Autenticado | `?estado=ACTIVO\|DEVUELTO` |
| PATCH | `/api/prestamos/:id/devolucion` | BIBLIOTECARIO | Calcula retraso y llama a multas |
| GET | `/api/socios/:id/prestamos` | BIBLIOTECARIO | Historial de cualquier socio |
| GET | `/api/reportes/mas-prestados` | BIBLIOTECARIO | Caché Redis 60 s (header `X-Cache: HIT/MISS`) |
| GET | `/salud` (gateway) | Público | Estado de core y multas (200 / 503) |
| * | `/multas` (gateway) | Nadie | 404: el microservicio es interno |

Respuestas: **401** sin token o token inválido, **403** rol insuficiente.

### Microservicio de multas (interno, header `x-token-interno` obligatorio)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/salud` | Estado del servicio |
| POST | `/multas` | `{ prestamoId, socioId, diasRetraso }` → multa con `monto = diasRetraso × VALOR_MULTA_DIA` |
| GET | `/multas` | Lista (filtro opcional `?socioId=`) — almacenamiento en memoria |

Si multas no responde, la devolución **igual se confirma**: el core responde `200` con
`"multa": { "pendiente": true, "diasRetraso": N }`.

### Eventos Socket.IO (conexión con `auth: { token }`)

| Evento | Sala | Cuándo |
|---|---|---|
| `prestamo:nuevo` | `bibliotecarios` | Se crea un préstamo |
| `prestamo:devuelto` | `socio:<id>` | Se devuelve un préstamo del socio (incluye la multa) |

Un token ausente o inválido rechaza la conexión en el handshake.

## Estructura del proyecto

```
.
├── docker-compose.yml          # gateway, core, multas, db, cache
├── Dockerfile                  # imagen del core
├── .env.example
├── prisma7.config.ts
├── prisma/
│   ├── schema.prisma           # Socio (passwordHash, rol), Libro (portada), Prestamo, enum Rol
│   ├── seed.js                 # TRUNCATE ... RESTART IDENTITY + bcrypt
│   └── migrations/             # inicial, auth_y_portada
├── src/                        # core (puerto 4001)
│   ├── server.js               # HTTP + Socket.IO
│   ├── app.js                  # rutas, /salud, /portadas
│   ├── socket.js               # auth JWT en handshake, salas, emitir()
│   ├── config/index.js
│   ├── lib/                    # cache.js (Redis), multas.js (cliente HTTP)
│   ├── middlewares/            # auth.js, subirPortada.js, validar.js, errores.js
│   ├── routes/                 # auth, libros, prestamos, socios, reportes
│   ├── controllers/
│   └── services/
├── servicios/
│   ├── multas/                 # Express :4002, Dockerfile, .env.example
│   └── gateway/                # Express + http-proxy-middleware :4000, Dockerfile, .env.example
├── escuchar.mjs                # cliente Socket.IO de prueba
└── carrera-biblioteca.mjs      # prueba de concurrencia del Parcial 1
```
