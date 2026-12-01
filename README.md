# 🚌 Chihuahueños — Sistema de venta de boletos

Sistema web para que **Chihuahueños S.A. de C.V.** venda boletos de autobús para viajes entre estados.
Proyecto final de **Desarrollo Web Avanzado 25-2**.

![NestJS](https://img.shields.io/badge/API-NestJS%2010-e0234e?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-000000?logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/DB-PostgreSQL%2016-336791?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?logo=docker&logoColor=white)

## ✨ Características

- **Rutas configurables:** vienen cargadas Oaxaca – Puebla, Chihuahua – Nuevo León,
  Baja California Norte – Baja California Sur y Chihuahua – CDMX, y se pueden agregar más sin tocar el código.
- **Selección de asientos en tiempo real:** mapa del autobús con asientos disponibles, tuyos, en proceso de compra y vendidos.
- **Sin choques entre usuarios:** un asiento seleccionado se reserva durante 5 minutos y nadie más puede tomarlo.
- **Compra de varios boletos** (hasta 6 por compra) y consulta de "Mis boletos".
- **Panel de administración** para crear rutas, programar viajes y revisar identidades.
- **BONUS – Verificación de identidad:** el cliente sube un archivo (JPG, PNG o PDF) y un administrador lo aprueba o rechaza.
- **Todo con un solo comando** gracias a `docker-compose`.

## 🧱 Stack

| Capa | Tecnología |
| --- | --- |
| API | NestJS 10, TypeORM, class-validator, Multer |
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS |
| Base de datos | PostgreSQL 16 |
| Infraestructura | Docker y Docker Compose |

## 🚀 Cómo ejecutarlo

Requisitos: [Docker](https://www.docker.com/) con Docker Compose.

```bash
git clone https://github.com/yayi02/Empresa-chihuahua.git
cd Empresa-chihuahua
docker compose up --build
```

| Servicio | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| API | http://localhost:3001 |
| Admin | http://localhost:3000/admin (token por defecto: `admin123`) |

Al primer arranque se cargan automáticamente las 4 rutas del enunciado con 14 viajes cada una.

Para detener todo: `docker compose down` (agrega `-v` para borrar también la base de datos y los archivos subidos).

### Variables de entorno

Todas son opcionales. Copia `.env.example` a `.env` para cambiarlas.

| Variable | Default | Descripción |
| --- | --- | --- |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `postgres` / `postgres` / `chihuahuenos` | Credenciales de PostgreSQL |
| `ADMIN_TOKEN` | `admin123` | Token para el panel `/admin` |
| `REQUIRE_VERIFIED_IDENTITY` | `false` | Si es `true`, solo compran clientes con identidad verificada |
| `SEED_DEMO_DATA` | `true` | Carga rutas y viajes de ejemplo si la base está vacía |
| `API_PUBLIC_URL` | `http://localhost:3001` | URL de la API vista desde el navegador |
| `WEB_PUBLIC_URL` | `http://localhost:3000` | Origen permitido por CORS |

## 🧭 Flujo de uso

1. En **Rutas** elige un destino y una salida.
2. Haz clic en los asientos que quieras; quedan reservados para ti con un contador de 5 minutos.
3. Escribe tu nombre y correo (solo la primera vez) y pulsa **Comprar**. El pago es simulado.
4. Consulta tus boletos en **Mis boletos**.
5. *(Opcional)* Sube tu identificación en **Mi perfil**.

## 🔒 ¿Cómo se evita que dos usuarios tomen el mismo asiento?

Cada asiento es una fila en la base de datos con estado `AVAILABLE`, `HELD` o `SOLD`.

1. Al hacer clic, el frontend llama a `POST /trips/:id/hold`.
2. La API ejecuta **un único `UPDATE` condicional dentro de una transacción**: solo actualiza el asiento si está libre,
   si su reserva ya venció o si ya era del mismo usuario. Postgres bloquea la fila, así que si dos personas hacen clic
   al mismo tiempo, solo una cumple la condición y la otra recibe `409 Conflict`.
3. La reserva expira a los 5 minutos. Se evalúa al consultar, por lo que no se necesita ningún cron.
4. `POST /trips/:id/purchase` solo vende asientos que el usuario aún tiene apartados y vigentes.
   Además existe una restricción única `(tripId, seatNumber)` en `tickets` como segunda barrera.
5. El mapa de asientos se refresca cada 4 segundos.

## 📡 Endpoints

🔒 = requiere el header `x-admin-token`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/routes` | Lista de rutas activas |
| POST | `/routes` 🔒 | Crear ruta |
| PATCH | `/routes/:id` 🔒 | Activar o desactivar ruta |
| GET | `/trips?routeId=` | Salidas futuras con asientos disponibles |
| POST | `/trips` 🔒 | Crear viaje (genera sus asientos) |
| GET | `/trips/:id/seats?holderId=` | Mapa de asientos |
| POST | `/trips/:id/hold` | Apartar asientos |
| POST | `/trips/:id/release` | Liberar asientos |
| POST | `/trips/:id/purchase` | Comprar asientos apartados |
| POST | `/customers` | Registrar o actualizar cliente |
| GET | `/customers/:id/tickets` | Boletos del cliente |
| POST | `/customers/:id/identity` | Subir documento (multipart, campo `file`) |
| GET | `/customers` 🔒 | Clientes con documento enviado |
| PATCH | `/customers/:id/identity` 🔒 | Verificar o rechazar identidad |
| GET | `/customers/:id/identity-file` 🔒 | Ver el documento subido |

## 📁 Estructura

```
.
├── docker-compose.yml
├── .env.example
├── api/                     # NestJS
│   └── src/
│       ├── common/          # guard de admin y utilidades
│       ├── routes/          # rutas
│       ├── trips/           # viajes, asientos, boletos y bloqueo/compra
│       ├── customers/       # clientes y archivos de identidad
│       └── seed/            # datos iniciales
└── web/                     # Next.js
    └── src/
        ├── app/             # páginas: inicio, rutas, asientos, boletos, perfil, admin
        └── lib/             # cliente de la API, tipos y utilidades
```


## ⚠️ Limitaciones

- El pago es simulado; no hay pasarela real.
- No hay login con contraseña: el cliente se identifica por correo y se recuerda en el navegador.
- TypeORM usa `synchronize: true` para crear las tablas; en producción se usarían migraciones.
- El token de administrador es sencillo; para producción convendría JWT con roles.
