# Lingue Pro — Frontend

Single-page app for the Lingue Pro language-learning platform.
Built with **Vite + React 18 + TypeScript**, **Tailwind CSS + shadcn/ui**,
**TanStack Query**, **axios**, **React Router**, **Zustand**, and
**React Hook Form + Zod**.

Talks to the FastAPI backend in [`../backend`](../backend).

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create a local env file
cp .env.example .env

# 3. Run the dev server
npm run dev
# → http://localhost:5173

# Make sure the backend is running on the URL set in VITE_API_URL
# (default: http://localhost:8000)
```

### Scripts

| Command            | What it does                                |
| ------------------ | ------------------------------------------- |
| `npm run dev`      | Start Vite dev server on port 5173          |
| `npm run build`    | Type-check and produce a production bundle  |
| `npm run preview`  | Serve the built bundle locally              |
| `npm run lint`     | Run ESLint across the project               |
| `npm run format`   | Run Prettier on `src/`                      |
| `npm run typecheck`| TypeScript project check without emitting   |

---

## Environment variables

All runtime-facing variables must be prefixed with `VITE_` and declared in
[`src/vite-env.d.ts`](src/vite-env.d.ts). They are validated at startup by
[`src/shared/config/env.ts`](src/shared/config/env.ts) using Zod, so the app
fails loudly on missing/invalid env, not silently at runtime.

| Key             | Example                  | Description              |
| --------------- | ------------------------ | ------------------------ |
| `VITE_API_URL`  | `http://localhost:8000`  | Base URL of FastAPI      |
| `VITE_APP_NAME` | `Lingue Pro`             | Display name of the app  |

---

## Adding shadcn/ui components

`components.json` is preconfigured, so adding components is one command:

```bash
npx shadcn@latest add button
npx shadcn@latest add input
npx shadcn@latest add label
npx shadcn@latest add form
npx shadcn@latest add card
npx shadcn@latest add dialog
npx shadcn@latest add dropdown-menu
npx shadcn@latest add table
```

Generated files land in `src/shared/components/ui/` and use the `@/` alias.

---

## Project structure

Feature-sliced. Each backend domain (see [`../backend/src/app/models`](../backend/src/app/models))
maps to one folder under `src/features/*` with a consistent internal layout.

```
frontend/
├── public/
├── src/
│   ├── main.tsx                 # React bootstrap
│   ├── App.tsx                  # <AppProviders><AppRouter /></AppProviders>
│   ├── index.css                # Tailwind + shadcn CSS vars
│   ├── vite-env.d.ts
│   │
│   ├── app/                     # App-level wiring (like backend/core)
│   │   ├── providers.tsx        # QueryClient, Router, ErrorBoundary, auth bridge
│   │   ├── router.tsx           # Route tree
│   │   ├── guards/              # RequireAuth, RedirectIfAuthenticated
│   │   ├── layouts/             # Root / Auth / Dashboard layouts
│   │   └── pages/               # App-level pages (NotFoundPage)
│   │
│   ├── features/                # One folder per backend domain
│   │   ├── auth/                # Reference implementation (fully wired)
│   │   │   ├── api/             # TanStack Query hooks
│   │   │   ├── components/      # LoginForm, RegisterForm
│   │   │   ├── pages/           # LoginPage, RegisterPage
│   │   │   ├── hooks/           # useAuth
│   │   │   ├── schemas/         # Zod validation schemas
│   │   │   ├── store/           # Zustand auth store (persisted)
│   │   │   ├── types/
│   │   │   └── index.ts         # Public surface of the feature
│   │   ├── dashboard/
│   │   ├── users/
│   │   ├── teachers/
│   │   ├── courses/             # List + detail pages, full CRUD hooks
│   │   ├── enrollments/
│   │   ├── lessons/
│   │   ├── exercises/
│   │   ├── certificates/
│   │   ├── posts/
│   │   ├── languages/
│   │   ├── countries/
│   │   ├── tiers/
│   │   └── tasks/
│   │
│   ├── shared/                  # Cross-cutting infrastructure
│   │   ├── api/
│   │   │   ├── axios.ts         # HTTP client + JWT refresh interceptor
│   │   │   ├── queryClient.ts   # TanStack Query defaults
│   │   │   └── endpoints.ts     # Central URL registry
│   │   ├── components/
│   │   │   ├── ui/              # shadcn/ui components
│   │   │   ├── ComingSoon.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   └── PageHeader.tsx
│   │   ├── hooks/               # useDebounce, usePagination
│   │   ├── lib/                 # cn, format, storage
│   │   ├── types/               # Paginated<T>, ApiError, Role, …
│   │   └── config/              # env.ts (Zod-validated)
│   │
│   └── assets/
│
├── index.html
├── vite.config.ts
├── tsconfig*.json
├── tailwind.config.ts
├── postcss.config.js
├── components.json
├── .eslintrc.cjs
├── .prettierrc
├── .env.example
└── package.json
```

### Architectural rules

- `features/*` folders **must not import each other**. If two features need
  the same thing, lift it into `shared/`. This mirrors the backend rule of
  keeping `core/` separate from `api/`.
- Every feature exposes its public surface only through its `index.ts`.
- All HTTP calls go through the single axios instance in
  [`src/shared/api/axios.ts`](src/shared/api/axios.ts), which handles
  attaching the access token and refreshing it on 401.
- Query keys are feature-scoped, e.g. `['courses', 'list', params]`, to make
  cache invalidation predictable.
- Forms use React Hook Form + Zod; schemas live next to the feature in
  `features/<name>/schemas/`.

---

## How to add a new feature

1. Create `src/features/<name>/` with `api/`, `components/`, `pages/`,
   `types/`, and `index.ts`.
2. Add endpoints to [`src/shared/api/endpoints.ts`](src/shared/api/endpoints.ts).
3. Write a React Query hook in `api/` (see [`features/courses/api`](src/features/courses/api/index.ts)
   for a full CRUD example).
4. Build pages/components, then register routes in
   [`src/app/router.tsx`](src/app/router.tsx) and a nav item in
   [`src/app/layouts/DashboardLayout.tsx`](src/app/layouts/DashboardLayout.tsx).

---

## Backend integration notes

The frontend expects the following endpoints on the FastAPI backend:

- `POST /api/auth/login` — OAuth2 password flow (form-encoded)
- `POST /api/auth/refresh` — body `{ refresh_token }`
- `POST /api/user` — register a student
- `POST /api/teacher` — register a teacher
- `GET  /api/users/me` — current user profile
- `GET  /api/{resource}` — paginated list (`courses`, `teachers`, `posts`, …)

### CORS

In development the Vite dev server runs on `http://localhost:5173`.
Make sure the backend allows it. In
[`../backend/src/app/core/config.py`](../backend/src/app/core/config.py) set:

```
CORS_ORIGINS=http://localhost:5173
```

(or leave the default `*` for local dev). With `withCredentials: true` the
backend must also set explicit origins — not `*` — whenever you enable
cookie-based refresh tokens.
