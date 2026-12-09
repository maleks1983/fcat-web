# FCat Web

A new React frontend for **FCat Operations**. The backend is the existing Spring Boot project `fcat` (REST API `/api/**`); this project only replaces the user interface.

## Stack

- **React 19 + TypeScript**, built with **Vite**
- **Mantine 8**: components, light/dark theme, mobile layout
- **TanStack Query**: loading and caching data; live updates over the backend's SSE (`/api/events`)
- **React Router 7**

## Running in development

You need Node.js 20+ and the `fcat` backend running (default `http://localhost:8080`).

```bash
npm install
npm run dev
```

Open http://localhost:5180. Requests to `/api` and `/uploads` are proxied to the backend, so no CORS setup is needed.

If the backend runs at a different address, create a `.env.local` file:

```
BACKEND_URL=http://192.168.1.10:8080
```

## Production build

```bash
npm run build
```

The result goes to `dist/`. There are two ways to serve it.

### Option 1: through the fcat backend

1. Copy [`deploy/spring-boot/SpaWebConfig.java`](deploy/spring-boot/SpaWebConfig.java) into `fcat/src/main/java/com/api/fcat/config/`.
2. In `fcat/src/main/resources/`, remove the old interface: `static/css`, `static/js`, `static/vendor`, `static/manifest.webmanifest` and `templates/index.html`. Keep `static/service-worker.js`: browsers that already subscribed to push notifications still use it.
3. Copy the contents of `dist/` into `fcat/src/main/resources/static/` and rebuild the backend.

`SpaWebConfig` serves the built files and returns `index.html` for every client-side route (`/orders`, `/admin/...`), because the router uses ordinary URLs rather than `#`. `/api/**` controllers and the existing `/uploads/**` handler are not affected, and unknown `/api/`, `/uploads/` and `/assets/` paths still return 404. The page paths need no login: `ApiAuthInterceptor` only covers `/api/**`.

### Option 2: a separate nginx (Docker)

```bash
docker build -t fcat-web .
docker run -d -p 80:80 -e BACKEND_URL=http://<backend-host>:8080 fcat-web
```

The image builds the frontend and serves it with nginx ([`deploy/nginx.conf.template`](deploy/nginx.conf.template)):

- `/api` and `/uploads` are proxied to `BACKEND_URL` (default `http://fcat:8080`, the backend's name on a shared Docker network);
- `/api/events` (live updates, SSE) is proxied without buffering and with a long timeout;
- uploads up to 50 MB;
- `/assets/*` (hashed file names) are cached for a year, `index.html` is never cached, so a new deploy is picked up on the next page load;
- every other path returns `index.html`.

To use nginx without Docker, take the `server` block from `deploy/nginx.conf.template`, replace `${BACKEND_URL}` with the backend address and `root` with the path to `dist/`.

## Checks

```bash
npm run typecheck   # TypeScript 7 (tsc --noEmit)
npm run lint        # ESLint
npm test            # Vitest: calculations in src/lib (*.test.ts)
```

GitHub Actions runs typecheck, lint, tests and build on every pull request and on pushes to `master` (`.github/workflows/ci.yml`).

TypeScript 7 has no JavaScript API yet, so typescript-eslint cannot use it. The project therefore installs two compilers: `typescript7` (an npm alias of TypeScript 7) for typechecking and the build, and `typescript` 6.0 only for ESLint. Once typescript-eslint supports TypeScript 7, drop the alias and go back to a single `typescript` dependency.

## API types

The types in `src/api/types.ts` are written by hand. `src/api/contract.ts` checks them at compile
time against the backend's API description: a field the page uses that the server's DTO no longer
has fails `npm run typecheck` with the name of the type. After a backend change:

```bash
# in fcat, with the server running locally (API_DOCS_ENABLED is on outside production)
scripts/export-openapi.sh http://localhost:8080 ../fcat-web/src/api/openapi.json
# here
npm run api:types   # regenerates src/api/schema.d.ts
npm run typecheck
```

## Structure

```
src/
  api/          HTTP client, DTO types, endpoints, live updates (SSE)
  auth/         login, current user, roles
  components/   DataTable (table with inline editing / cards on phones),
                EditableValue, TaskCard, ShiftCard, shared elements
  layout/       app shell: sidebar on desktop, bottom bar on phones
  lib/          formatting, labels, notifications, mutation helpers
  pages/        pages; pages/admin — administration sections
```

## Administration

Every section (tasks, users, products, operations, firmware, work shifts) is a table:

- **click a value** to edit it in place: text and numbers save on Enter or when the field loses focus, lists, dates and switches save immediately, Esc cancels;
- the ✏️ button opens the full edit form; the 🗑 button deletes after confirmation;
- search, column sorting, paging;
- on a phone the table turns into cards with the same in-place editing.

### Backend quirks the frontend accounts for

- `PATCH /api/order-requests/{id}` **overwrites every field** of the order. So every change, even of a single cell, first loads the full order (`GET /api/order-requests/{id}`) and sends it back whole, so the address and the client's details are not wiped.
- `PUT /api/firmware/{id}` likewise replaces every field: the whole record is always sent.
- `PUT /api/users/{id}` with an empty password keeps the current one.
- `GET /api/work-shifts/my-active` returns 404 when there is no open shift: the frontend treats that as "no shift".
