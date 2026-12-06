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

The result goes to `dist/`. There are two ways to serve it:

1. **Through the backend.** Copy the contents of `dist/` into `fcat/src/main/resources/static/`. The backend then also needs to return `index.html` for every non-API path (`/orders`, `/admin/...`), because the router uses ordinary URLs rather than `#`.
2. **A separate web server** (nginx or similar): serve `dist/`, proxy `/api` and `/uploads` to the backend, and send every other path to `index.html`.

## Checks

```bash
npm run typecheck   # TypeScript 7 (tsc --noEmit)
npm run lint        # ESLint
```

GitHub Actions runs typecheck, lint and build on every pull request and on pushes to `master` (`.github/workflows/ci.yml`).

TypeScript 7 has no JavaScript API yet, so typescript-eslint cannot use it. The project therefore installs two compilers: `typescript7` (an npm alias of TypeScript 7) for typechecking and the build, and `typescript` 6.0 only for ESLint. Once typescript-eslint supports TypeScript 7, drop the alias and go back to a single `typescript` dependency.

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
