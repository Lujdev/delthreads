import Link from "next/link";

import { signIn, signUp } from "@/app/auth/actions";
import { AuthFeedbackToast } from "@/components/auth-feedback-toast";

type LoginPageProps = {
  searchParams: Promise<{
    message?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = params.next ?? "/dashboard";
  const message = params.message;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-8 px-6 py-12 md:px-10">
      <AuthFeedbackToast />

      <div className="paper-card grid overflow-hidden rounded-3xl border border-border/70 md:grid-cols-2">
        <section className="relative flex flex-col justify-between gap-6 border-b border-border/70 p-8 md:border-r md:border-b-0 md:p-10">
          <div className="absolute -top-20 -right-12 h-48 w-48 rounded-full bg-primary/12 blur-2xl" />
          <p className="w-fit rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            DelThreads Access
          </p>
          <div className="space-y-3">
            <h1 className="hero-outline text-4xl font-extrabold tracking-tight md:text-5xl">
              Control panel
            </h1>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Sign in with your Supabase user to manage your Threads cleanup workflows.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Secure by server-side session refresh and middleware route protection.
          </p>
        </section>

        <section className="space-y-6 p-8 md:p-10">
          {message ? (
            <p className="rounded-xl border border-border/80 bg-background/80 px-3 py-2 text-sm">
              {message}
            </p>
          ) : null}

          <form action={signIn} className="space-y-3 rounded-2xl border border-border/70 bg-background/70 p-4">
            <input type="hidden" name="next" value={nextPath} />
            <p className="text-sm font-semibold">Sign in</p>
            <label className="block space-y-1 text-sm">
              <span>Email</span>
              <input
                required
                type="email"
                name="email"
                className="w-full rounded-xl border border-border bg-background px-3 py-2"
                placeholder="you@example.com"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Password</span>
              <input
                required
                type="password"
                name="password"
                className="w-full rounded-xl border border-border bg-background px-3 py-2"
                placeholder="********"
              />
            </label>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
            >
              Continue
            </button>
          </form>

          <form action={signUp} className="space-y-3 rounded-2xl border border-border/70 bg-background/70 p-4">
            <p className="text-sm font-semibold">Create account</p>
            <label className="block space-y-1 text-sm">
              <span>New email</span>
              <input
                required
                type="email"
                name="email"
                className="w-full rounded-xl border border-border bg-background px-3 py-2"
                placeholder="new@example.com"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>New password</span>
              <input
                required
                type="password"
                name="password"
                className="w-full rounded-xl border border-border bg-background px-3 py-2"
                placeholder="At least 6 characters"
              />
            </label>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground transition-transform hover:-translate-y-0.5"
            >
              Register
            </button>
          </form>

          <Link href="/" className="inline-flex text-sm text-muted-foreground underline underline-offset-4">
            Back to home
          </Link>
        </section>
      </div>
    </main>
  );
}
