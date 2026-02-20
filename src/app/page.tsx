import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center gap-8 px-6 py-12 md:px-10">
      <section className="paper-card relative overflow-hidden rounded-3xl border border-border/70 p-8 md:p-12">
        <div className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-primary/16 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-accent/18 blur-3xl" />

        <p className="mb-4 w-fit rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Threads cleanup console
        </p>
        <h1 className="hero-outline text-5xl font-extrabold tracking-tight md:text-6xl">DelThreads</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
          DelThreads te permite revisar y limpiar contenido de Threads con control real: preview paginado,
          filtros por tipo (publicaciones, reposts y respuestas), seleccion manual y borrado respetando la
          cuota diaria de la API.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            {user ? "Abrir dashboard" : "Iniciar sesion"}
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-background/70 px-4 py-2 text-sm font-medium"
          >
            Acceso
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <h2 className="text-lg font-bold tracking-tight">1. Conecta tu cuenta</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            OAuth de Threads desde el dashboard, sin exponer secretos en cliente.
          </p>
        </article>
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <h2 className="text-lg font-bold tracking-tight">2. Filtra y revisa</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Carga lotes grandes, separa por publicaciones/reposts/respuestas y valida antes de borrar.
          </p>
        </article>
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <h2 className="text-lg font-bold tracking-tight">3. Elimina con control</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Respeta quota diaria y mantiene historial de cuantas eliminaciones haces por dia.
          </p>
        </article>
      </section>

      <section className="paper-card rounded-2xl border border-border/70 p-5 text-sm text-muted-foreground">
        Estado de sesion: {user ? `conectado como ${user.email}` : "sin sesion activa"}.
      </section>
    </main>
  );
}
