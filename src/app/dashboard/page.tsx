import Link from "next/link";
import { redirect } from "next/navigation";

import { signOut } from "@/app/auth/actions";
import { ThreadsPreviewPanel } from "@/components/threads-preview-panel";
import { createClient } from "@/lib/supabase/server";

type DashboardPageProps = {
  searchParams: Promise<{
    message?: string;
  }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: account } = await supabase
    .from("connected_accounts")
    .select("id, username, provider_user_id")
    .eq("user_id", user.id)
    .eq("provider", "threads")
    .maybeSingle();

  const isConnected = Boolean(account?.id);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-10 md:px-10">
      <header className="paper-card relative overflow-hidden rounded-3xl border border-border/70 p-8 md:p-10">
        <div className="pointer-events-none absolute -top-24 right-0 h-60 w-60 rounded-full bg-primary/14 blur-3xl" />
        <p className="w-fit rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Workspace
        </p>
        <h1 className="hero-outline mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">
          Espacio de limpieza Threads
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Opera con filtro por tipo de contenido, seleccion manual y borrado con control de cuota diaria.
          Sesion activa para <strong>{user.email}</strong>.
        </p>

        {params.message ? (
          <p className="mt-4 rounded-xl border border-border/70 bg-background/80 px-3 py-2 text-sm">
            {params.message}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="/api/threads/connect"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            {isConnected ? "Reconnect Threads" : "Connect Threads"}
          </a>
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl border border-border bg-background/70 px-4 py-2 text-sm font-medium"
            >
              Sign out
            </button>
          </form>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-background/70 px-4 py-2 text-sm font-medium"
          >
            Home
          </Link>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Cuenta Threads</p>
          <p className="mt-2 text-sm font-medium">
            {isConnected
              ? `Conectada como @${account?.username || account?.provider_user_id}`
              : "Sin conexion"}
          </p>
        </article>
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Modo</p>
          <p className="mt-2 text-sm font-medium">Publicaciones + reposts + respuestas</p>
        </article>
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Escala</p>
          <p className="mt-2 text-sm font-medium">Preview paginado hasta 1000 resultados</p>
        </article>
      </section>

      <ThreadsPreviewPanel connected={isConnected} />
    </main>
  );
}
