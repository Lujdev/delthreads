import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-8 px-6 py-12 md:px-10">
      <section className="paper-card relative overflow-hidden rounded-3xl border border-border/70 p-8 md:p-10">
        <div className="absolute -top-16 -right-12 h-44 w-44 rounded-full bg-primary/18 blur-2xl" />
        <p className="mb-3 w-fit rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Threads Cleanup Suite
        </p>
        <h1 className="hero-outline text-5xl font-extrabold tracking-tight md:text-6xl">
          DelThreads
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
          Opinionated control room for safe and auditable post cleanup flows with Supabase-authenticated access.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            {user ? "Open dashboard" : "Sign in"}
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-background/70 px-4 py-2 text-sm font-medium"
          >
            Auth
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <h2 className="text-xl font-bold tracking-tight">Session</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {user ? `Signed in as ${user.email}` : "No active session."}
          </p>
        </article>
        <article className="paper-card rounded-2xl border border-border/70 p-5">
          <h2 className="text-xl font-bold tracking-tight">Status</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            App Router SSR auth, middleware refresh, shadcn-ui baseline, and toast system are active.
          </p>
        </article>
      </section>

      <section className="paper-card rounded-2xl border border-border/70 p-5 text-sm text-muted-foreground">
        Next step after auth shell: connect Threads OAuth and add filtered preview-delete workflow.
      </section>
    </main>
  );
}

