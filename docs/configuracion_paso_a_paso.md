# Configuracion paso a paso (Supabase + Meta Threads + Local)

Esta guia deja DelThreads funcionando localmente con:
- Login via Supabase (email/password)
- Conexion a Threads via OAuth (Meta)
- Preview y borrado (si tu app tiene `threads_delete`)

Docs relacionadas (fuente de verdad en este repo):
- `docs/required_setup.md`
- `docs/supabase_state.md`
- `.env.example`

## 0) Requisitos locales
1. Node.js 20+ (LTS recomendado)
2. `pnpm`
3. Dependencias:

```bash
pnpm install
```

## 1) Crear `.env.local`
En la raiz del repo:

```bash
cp .env.example .env.local
```

Completa `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=http://localhost:3000/api/threads/callback
META_THREADS_SCOPES=threads_basic,threads_delete
```

Notas:
- `SUPABASE_SERVICE_ROLE_KEY` y `META_APP_SECRET` son secretos: solo server-side (nunca en el navegador).
- Cada cambio en `.env.local` requiere reiniciar `pnpm dev`.
- Si despliegas en Vercel, en lugar de `http://localhost:3000/...` usa `https://delthreads.vercel.app/...`.

## 2) Supabase: obtener URL y keys
En tu Supabase Dashboard (tu proyecto):

1. Ve a `Project Settings` -> `API`
2. Copia estos valores:
   - `NEXT_PUBLIC_SUPABASE_URL`: "Project URL"
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: key `anon` (public)
   - `SUPABASE_SERVICE_ROLE_KEY`: key `service_role` (secret)

## 3) Supabase Auth: URL Configuration (obligatorio)
En Supabase:

1. Ve a `Auth` -> `URL Configuration`
2. Configura:
   - `Site URL`: `http://localhost:3000`
   - `Redirect URLs` agrega:
     - `http://localhost:3000/login`
     - `http://localhost:3000/dashboard`

Importante:
- No necesitas activar "OAuth Server" de Supabase para este proyecto.
  Esa opcion es para que Supabase actue como proveedor OAuth para aplicaciones de terceros, y aqui no se usa.

## 4) Supabase DB (solo si tu proyecto esta vacio)
Si estas usando el proyecto Supabase ya preparado para este repo, puedes saltarte este paso.

Si creaste un proyecto Supabase nuevo/vacio, necesitas las tablas y RLS.

En Supabase:
1. Ve a `SQL Editor`
2. Ejecuta este SQL (minimo funcional para el flujo actual):

```sql
-- Extensions
create extension if not exists "pgcrypto";

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- connected_accounts
create table if not exists public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  provider text not null check (provider in ('threads')),
  provider_user_id text not null,
  username text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists connected_accounts_user_id_idx
  on public.connected_accounts(user_id);

create unique index if not exists connected_accounts_provider_user_unique
  on public.connected_accounts(provider, provider_user_id);

drop trigger if exists trg_connected_accounts_updated_at on public.connected_accounts;
create trigger trg_connected_accounts_updated_at
before update on public.connected_accounts
for each row execute function public.set_updated_at();

alter table public.connected_accounts enable row level security;

drop policy if exists "connected_accounts_select_own" on public.connected_accounts;
create policy "connected_accounts_select_own"
on public.connected_accounts for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "connected_accounts_insert_own" on public.connected_accounts;
create policy "connected_accounts_insert_own"
on public.connected_accounts for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "connected_accounts_update_own" on public.connected_accounts;
create policy "connected_accounts_update_own"
on public.connected_accounts for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "connected_accounts_delete_own" on public.connected_accounts;
create policy "connected_accounts_delete_own"
on public.connected_accounts for delete
to authenticated
using (user_id = auth.uid());

-- oauth_tokens (solo server con service role)
create table if not exists public.oauth_tokens (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.connected_accounts(id) on delete cascade,
  access_token text not null,
  refresh_token text null,
  token_type text null,
  scopes text[] not null default '{}'::text[],
  expires_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists oauth_tokens_account_id_idx
  on public.oauth_tokens(account_id);

drop trigger if exists trg_oauth_tokens_updated_at on public.oauth_tokens;
create trigger trg_oauth_tokens_updated_at
before update on public.oauth_tokens
for each row execute function public.set_updated_at();

alter table public.oauth_tokens enable row level security;
-- Sin policies: usuarios normales no acceden. El service role opera server-side.

-- delete_jobs y delete_job_runs (no es imprescindible para el flujo actual, pero deja el estado listo)
create table if not exists public.delete_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  account_id uuid not null references public.connected_accounts(id) on delete cascade,
  mode text not null default 'last_n' check (mode in ('last_n')),
  n integer not null,
  status text not null default 'active' check (status in ('active', 'paused')),
  cursor_state jsonb not null default '{}'::jsonb,
  last_run_at timestamptz null,
  next_run_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_delete_jobs_updated_at on public.delete_jobs;
create trigger trg_delete_jobs_updated_at
before update on public.delete_jobs
for each row execute function public.set_updated_at();

alter table public.delete_jobs enable row level security;

drop policy if exists "delete_jobs_select_own" on public.delete_jobs;
create policy "delete_jobs_select_own"
on public.delete_jobs for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "delete_jobs_insert_own" on public.delete_jobs;
create policy "delete_jobs_insert_own"
on public.delete_jobs for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "delete_jobs_update_own" on public.delete_jobs;
create policy "delete_jobs_update_own"
on public.delete_jobs for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "delete_jobs_delete_own" on public.delete_jobs;
create policy "delete_jobs_delete_own"
on public.delete_jobs for delete
to authenticated
using (user_id = auth.uid());

create table if not exists public.delete_job_runs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.delete_jobs(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz null,
  requested_count integer not null default 0,
  deleted_count integer not null default 0,
  skipped_count integer not null default 0,
  error_count integer not null default 0,
  error_summary text null
);

alter table public.delete_job_runs enable row level security;

drop policy if exists "delete_job_runs_select_own" on public.delete_job_runs;
create policy "delete_job_runs_select_own"
on public.delete_job_runs for select
to authenticated
using (
  exists (
    select 1
    from public.delete_jobs j
    where j.id = delete_job_runs.job_id
      and j.user_id = auth.uid()
  )
);
```

## 5) Meta Developers: obtener credenciales de Threads
En Meta Developers Dashboard (tu app de Threads):

1. Ve a `My Apps` -> selecciona tu app
2. Ve a `Settings` -> `Basic`
3. Copia:
   - `META_APP_ID`: "App ID"
   - `META_APP_SECRET`: "App Secret" (boton "Show")

## 6) Meta OAuth: configurar Redirect URI
`META_REDIRECT_URI` debe coincidir EXACTAMENTE con el Redirect URI configurado en Meta.

Valor recomendado (local):
- `http://localhost:3000/api/threads/callback`

Valor recomendado (Vercel):
- `https://delthreads.vercel.app/api/threads/callback`

En Meta, en la seccion donde se configura OAuth/Threads (el nombre exacto puede variar):
- Agrega `http://localhost:3000/api/threads/callback` en "Valid OAuth Redirect URIs" (o equivalente)

Si usas Vercel y el formulario de Meta no guarda, completa estos 3 campos con URLs HTTPS validas:
- `Redirigir URL de devolucion de llamada`: `https://delthreads.vercel.app/api/threads/callback`
- `Desinstalar URL de devolucion de llamada`: `https://delthreads.vercel.app/deauthorize`
- `Eliminar URL de devolucion de llamada`: `https://delthreads.vercel.app/data-deletion`

Notas importantes de validacion en Meta:
- Evita errores de typo de dominio (por ejemplo `.ap` en vez de `.app`).
- El redirect principal debe quedar agregado como item/lista en el input (pill/chip), no solo escrito.
- Asegurate de que las URLs responden 200 en el navegador antes de guardar.

## 7) Scopes (permisos) de Threads
En `.env.local`:
- Solo preview: `META_THREADS_SCOPES=threads_basic`
- Preview + borrado: `META_THREADS_SCOPES=threads_basic,threads_delete`

Si `threads_delete` no esta disponible para tu app o tu cuenta de prueba, el flujo de borrado fallara.
En ese caso, usa solo `threads_basic`.

Importante:
- Si cambias scopes, vuelve a conectar Threads desde el dashboard para refrescar el token con los nuevos permisos.

## 8) Levantar la app
```bash
pnpm dev
```

URLs utiles:
- `http://localhost:3000/login`
- `http://localhost:3000/dashboard`

## 9) Checklist de prueba funcional
1. Abre `/login` y crea/inicia sesion (Supabase email/password)
2. En `/dashboard`, clic en `Connect Threads`
3. Completa el OAuth de Meta
4. Ejecuta `Posts preview` y valida que aparecen posts
5. (Si tienes `threads_delete`) selecciona posts y ejecuta delete
6. Verifica que la cuota se actualiza (Threads limita ~100 borrados por ventana movil de 24h por cuenta)

## 10) Troubleshooting rapido
- `Invalid OAuth state`: reinicia el flujo desde `/dashboard` y no abras el callback directo
- `Missing env var`: revisa `.env.local` y reinicia `pnpm dev`
- `Redirect URI mismatch`: el redirect de Meta debe ser EXACTO a `META_REDIRECT_URI`
- `El formulario no se puede guardar` en Meta: revisa typos en dominio, usa HTTPS en Vercel y completa tambien `Desinstalar` + `Eliminar` callback URLs.
- `Redirect URIs: Especifica un URI de redireccionamiento de OAuth`: agrega exactamente `https://delthreads.vercel.app/api/threads/callback` y confirma que quede como item guardado en el campo.
- Error de permisos al borrar: confirma `threads_delete` en scopes y reconecta Threads
- Cuota 0: espera a que la ventana movil de 24h libere cupo
