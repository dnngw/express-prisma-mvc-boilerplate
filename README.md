# Express + JavaScript (ESM) + Prisma 7 Backend Boilerplate

A production-ready backend service boilerplate built with **Express 5**, **JavaScript (ES Modules)**, and **Prisma 7** (`@prisma/adapter-pg` + PostgreSQL) using a scalable **MVC + Service + Repository** architecture (grouped by technical role rather than feature-modular or Clean/Hexagonal folders).

---

## Tech Stack

- **Runtime & Module System:** Node.js (`>=20.19`) with native ES Modules (`import` / `export`)
- **Web Framework:** Express 5 (`helmet`, `cors`, `compression`, `express-rate-limit`)
- **Database & ORM:** PostgreSQL + **Prisma 7** (`prisma.config.js` + `@prisma/adapter-pg` driver adapter)
- **Authentication & Authorization:** JWT Access + Refresh Token rotation (`jsonwebtoken`) & password hashing (`bcryptjs`) + Role-Based Access Control (`USER`, `ADMIN`)
- **Validation:** Request `body`, `query`, and `params` validation via **Zod**
- **Logging:** Structured JSON logging via **Pino** (`pino-http` + `pino-pretty` in development)
- **API Documentation:** OpenAPI 3.0 + **Swagger UI** (`/api/docs`)
- **Testing & Code Quality:** **Vitest**, **Supertest**, **ESLint** (Flat Config), **Prettier**
- **Containerization:** Multi-stage `Dockerfile` + `docker-compose.yml`

---

## Architecture & Request Lifecycle

`Routes` → `Middlewares (Auth / RBAC / Zod)` → `Controllers` → `Services` → `Repositories` → `Prisma 7 / Models` → `Views (JSON)`

```text
├── prisma/
│   ├── migrations/              # SQL migration history
│   ├── schema.prisma            # Prisma 7 data models (User, RefreshToken)
│   └── seed.js                  # Idempotent database seed script
├── src/
│   ├── config/
│   │   ├── database.js          # Prisma 7 client singleton with @prisma/adapter-pg
│   │   ├── env.js               # Zod-validated environment configuration
│   │   └── logger.js            # Pino structured logger with sensitive-field redaction
│   ├── models/                  # Domain model helpers, enums, and field projections
│   │   ├── user.model.js
│   │   └── refreshToken.model.js
│   ├── repositories/            # Data-access layer encapsulating all Prisma queries
│   │   ├── health.repository.js
│   │   ├── user.repository.js
│   │   └── refreshToken.repository.js
│   ├── services/                # Business logic, rules, auth orchestration, and errors
│   │   ├── health.service.js
│   │   ├── auth.service.js
│   │   └── user.service.js
│   ├── controllers/             # Thin HTTP controllers delegating to Services & Views
│   │   ├── health.controller.js
│   │   ├── auth.controller.js
│   │   └── user.controller.js
│   ├── views/                   # JSON presenters & serializers
│   │   ├── api.view.js          # Uniform { success, message, data, meta } envelope
│   │   └── user.view.js         # Strips sensitive fields (e.g. passwordHash)
│   ├── routes/                  # Express routers mapping URLs & middlewares to Controllers
│   │   ├── index.js
│   │   ├── health.routes.js
│   │   ├── auth.routes.js
│   │   └── user.routes.js
│   ├── middlewares/             # Auth, RBAC, Zod validation, rate-limiting, error handler
│   ├── validators/              # Zod request validation schemas
│   ├── docs/                    # OpenAPI 3.0 specification
│   ├── utils/                   # ApiError, asyncHandler, JWT, and password helpers
│   ├── app.js                   # Express application setup
│   └── server.js                # HTTP server entry point & graceful shutdown
├── tests/
│   ├── unit/                    # Unit tests for utilities, views, and services
│   └── integration/             # Supertest HTTP integration tests
├── Dockerfile
├── docker-compose.yml
└── prisma.config.js             # Prisma 7 CLI & migration configuration
```

---

## Quick Start

### 1. Install Dependencies & Configure Environment

```bash
npm install
cp .env.example .env
```

> `postinstall` automatically runs `prisma generate` to generate the Prisma 7 client into `src/generated/prisma`.

### 2. Start PostgreSQL (via Docker Compose)

```bash
docker compose up -d postgres
```

### 3. Run Migrations & Seed Default Users

```bash
npm run db:migrate
npm run db:seed
```

Default seeded accounts:

- **Admin:** `admin@example.com` / `Admin@12345`
- **User:** `user@example.com` / `User@12345`

### 4. Start Development Server

```bash
npm run dev
```

- **API Base URL:** `http://localhost:3000/api/v1`
- **Swagger UI:** `http://localhost:3000/api/docs`
- **OpenAPI JSON:** `http://localhost:3000/api/docs.json`

---

## Running Everything with Docker

To start both PostgreSQL and the production API container (which automatically applies pending Prisma migrations on startup):

```bash
docker compose up --build -d
```

---

## Available Scripts

| Script                      | Description                                               |
| --------------------------- | --------------------------------------------------------- |
| `npm run dev`               | Start server in watch mode (`node --watch src/server.js`) |
| `npm start`                 | Start server in production mode                           |
| `npm run db:generate`       | Generate Prisma 7 client                                  |
| `npm run db:migrate`        | Create and apply migrations in development                |
| `npm run db:migrate:deploy` | Apply pending migrations in staging/production            |
| `npm run db:seed`           | Seed default admin and regular user accounts              |
| `npm run db:studio`         | Open Prisma Studio GUI                                    |
| `npm test`                  | Run unit and integration tests with Vitest                |
| `npm run test:coverage`     | Run tests with V8 coverage report                         |
| `npm run lint`              | Lint codebase with ESLint                                 |
| `npm run format`            | Format files with Prettier                                |

---

## API Endpoints Overview

| Method   | Endpoint                | Access        | Description                                      |
| -------- | ----------------------- | ------------- | ------------------------------------------------ |
| `GET`    | `/api/v1/health`        | Public        | Liveness check                                   |
| `GET`    | `/api/v1/health/ready`  | Public        | Readiness check (verifies PostgreSQL connection) |
| `POST`   | `/api/v1/auth/register` | Public        | Register a new user account                      |
| `POST`   | `/api/v1/auth/login`    | Public        | Authenticate and receive access + refresh tokens |
| `POST`   | `/api/v1/auth/refresh`  | Public        | Rotate refresh token and issue new access token  |
| `POST`   | `/api/v1/auth/logout`   | Public        | Revoke refresh token                             |
| `GET`    | `/api/v1/auth/me`       | Authenticated | Get current authenticated user profile           |
| `PATCH`  | `/api/v1/users/me`      | Authenticated | Update own profile or change password            |
| `GET`    | `/api/v1/users`         | Admin         | Paginated & filterable list of users             |
| `POST`   | `/api/v1/users`         | Admin         | Create a new user with custom role               |
| `GET`    | `/api/v1/users/:id`     | Admin or Self | Get user details by UUID                         |
| `PATCH`  | `/api/v1/users/:id`     | Admin         | Update user details, role, or active status      |
| `DELETE` | `/api/v1/users/:id`     | Admin         | Delete user by UUID                              |

---

## Adding a New Feature

1. **Schema:** Add your table definition in `prisma/schema.prisma`, then run `npm run db:migrate`.
2. **Model (`src/models/<feature>.model.js`):** Define domain helpers, normalization functions, or constants.
3. **Repository (`src/repositories/<feature>.repository.js`):** Encapsulate all `prisma.<model>.*` queries.
4. **Service (`src/services/<feature>.service.js`):** Implement business logic, validations, and throw `ApiError`s when rules fail.
5. **View (`src/views/<feature>.view.js`):** Serialize outgoing objects cleanly and return via `ApiView`.
6. **Validator (`src/validators/<feature>.validator.js`):** Define Zod schemas for `body`, `query`, and `params`.
7. **Controller (`src/controllers/<feature>.controller.js`):** Keep thin — call the Service and return via the View.
8. **Routes (`src/routes/<feature>.routes.js`):** Wire endpoints with `authenticate`, `authorize`, and `validate`, then mount in `src/routes/index.js`.
