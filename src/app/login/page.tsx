import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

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
    <main className="min-h-screen overflow-hidden bg-white px-6 py-10 text-slate-900 md:px-10">
      <AuthFeedbackToast />

      <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/70 lg:grid-cols-[1.05fr_1fr]">
        <section className="relative border-b border-slate-100 bg-slate-50 px-8 py-10 lg:border-r lg:border-b-0 lg:px-10 lg:py-12">
          <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] [background-size:36px_36px]" />
          <div className="pointer-events-none absolute left-1/2 top-8 h-64 w-64 -translate-x-1/2 rounded-full bg-indigo-200/40 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-2">
              <Image
                src="/delThreadsIcono.svg"
                alt="DeleteThreads logo"
                width={32}
                height={32}
                className="h-8 w-8 rounded"
                priority
              />
              <span className="text-sm font-semibold tracking-tight">DeleteThreads</span>
            </div>

            <p className="mt-10 inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Secure Access
            </p>
            <h1 className="mt-5 max-w-md text-4xl font-extrabold tracking-tight md:text-5xl">
              Manage your Threads cleanup workspace
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500 md:text-base">
              Sign in with your Supabase account and continue with preview, selection and quota-aware deletion.
            </p>

            <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Flow</p>
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                <li>1. Connect Threads account</li>
                <li>2. Run preview with filters</li>
                <li>3. Confirm and delete selected posts</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="px-8 py-10 lg:px-10 lg:py-12">
          <div className="mx-auto max-w-md space-y-6">
            {message ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {message}
              </p>
            ) : null}

            <form action={signIn} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <input type="hidden" name="next" value={nextPath} />
              <p className="text-base font-semibold">Sign in</p>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-slate-600">Email</span>
                <input
                  required
                  type="email"
                  name="email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-indigo-200 transition focus:ring-2"
                  placeholder="you@example.com"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-slate-600">Password</span>
                <input
                  required
                  type="password"
                  name="password"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-indigo-200 transition focus:ring-2"
                  placeholder="********"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <form action={signUp} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-base font-semibold">Create account</p>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-slate-600">New email</span>
                <input
                  required
                  type="email"
                  name="email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-indigo-200 transition focus:ring-2"
                  placeholder="new@example.com"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-slate-600">New password</span>
                <input
                  required
                  type="password"
                  name="password"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-indigo-200 transition focus:ring-2"
                  placeholder="At least 6 characters"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200"
              >
                Register
              </button>
            </form>

            <Link href="/" className="inline-flex text-sm text-slate-500 underline underline-offset-4">
              Back to home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
