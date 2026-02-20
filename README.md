# DelThreads

[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black)](https://nextjs.org/)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E)
![pnpm](https://img.shields.io/badge/pnpm-required-F69220)
![Node](https://img.shields.io/badge/Node-%3E%3D20-339933)

Dashboard personal para conectar tu cuenta de Threads, previsualizar posts con filtros y borrar de forma selectiva, respetando la cuota de la API.

Disclaimer: no es un producto oficial ni esta afiliado a Meta.

## Vista rapida

![DelThreads screenshot](docs/tipo_contenido.png)

## Que hace

- Login con Supabase Auth (email/password)
- Conectar cuenta de Threads via OAuth
- Preview de posts con filtros (fecha, tipos, query, etc.)
- Seleccion manual y borrado con control de cuota

Nota cuota: Threads permite max 100 borrados por ventana movil de 24h (por cuenta).

## Stack

- Next.js (App Router) + TypeScript + React 19
- Tailwind v4 + shadcn-ui
- Supabase (Auth + Postgres) con `@supabase/ssr`
- Validacion con `zod`

## Requisitos

- Node.js >= 20 (LTS recomendado)
- `pnpm` (unico package manager soportado)

## Quickstart (local)

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Luego completa el setup externo (obligatorio): `docs/required_setup.md`.

URLs utiles:

- `http://localhost:3000/login`
- `http://localhost:3000/dashboard`

## Variables de entorno

Client:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Server-only:

- `SUPABASE_SERVICE_ROLE_KEY`
- `META_APP_ID`
- `META_APP_SECRET`
- `META_REDIRECT_URI` (ej: `http://localhost:3000/api/threads/callback`)
- `META_THREADS_SCOPES` (esperado: `threads_basic,threads_delete`)

Seguridad: nunca expongas `SUPABASE_SERVICE_ROLE_KEY` ni `META_APP_SECRET` en el cliente. `.env*` esta ignorado por git.

## Como funciona (alto nivel)

Flujo:

1) Login (Supabase)
2) Connect Threads (OAuth)
3) Preview (lista + filtros)
4) Select + Delete (borra hasta `min(seleccionados, cuota_disponible)`)

Endpoints implementados:

- `GET /api/threads/connect`
- `GET /api/threads/callback`
- `POST /api/threads/preview`
- `POST /api/threads/delete`

Datos en Supabase (estado esperado):

- tablas: `public.connected_accounts`, `public.oauth_tokens`, `public.delete_jobs`, `public.delete_job_runs`
- RLS habilitado; `oauth_tokens` bloqueada para usuarios autenticados (solo server con service role)

## Validacion

Hoy no hay suite formal de tests automatizados; la validacion operativa es:

```bash
pnpm lint
pnpm build
```

## Docs

- `docs/required_setup.md`: pasos manuales (Meta/Supabase) y `.env.local`
- `docs/supabase_state.md`: estado esperado de migraciones/seguridad en Supabase

## Scripts

- `pnpm dev`
- `pnpm build`
- `pnpm start`
- `pnpm lint`
