import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  EyeOff,
  Layers3,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";

const features = [
  {
    title: "Secure API integration",
    description:
      "OAuth with official Threads endpoints. No password sharing, no scraping, no browser automation fallback.",
    icon: ShieldCheck,
  },
  {
    title: "Bulk deletion with filters",
    description:
      "Preview up to 1000 posts, split by publications, reposts and replies, then remove only what you select.",
    icon: Layers3,
  },
  {
    title: "Privacy first workflow",
    description:
      "Runs server-side with Supabase auth and scoped tokens. Manual confirmation before destructive actions.",
    icon: EyeOff,
  },
];

const plans = [
  {
    name: "Starter",
    price: "$0",
    cta: "Get started",
    featured: false,
    items: ["50 deletions/mo", "Basic filters", "Community support"],
  },
  {
    name: "Pro",
    price: "$12",
    cta: "Start free trial",
    featured: true,
    items: ["Deletion quota visibility", "Advanced filtering", "Priority support"],
  },
  {
    name: "Enterprise",
    price: "$49",
    cta: "Contact sales",
    featured: false,
    items: ["Everything in Pro", "Team workflows", "Audit-ready reporting"],
  },
];

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen overflow-x-hidden bg-white text-slate-900">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Image
              src="/delThreadsIcono.svg"
              alt="DeleteThreads logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg"
              priority
            />
            <span className="text-sm font-semibold tracking-tight">DeleteThreads</span>
          </div>

          <nav className="hidden items-center gap-8 text-sm text-slate-500 md:flex">
            <a href="#features" className="transition-colors hover:text-slate-900">
              Features
            </a>
            <a href="#pricing" className="transition-colors hover:text-slate-900">
              Pricing
            </a>
            <a href="#faq" className="transition-colors hover:text-slate-900">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="hidden text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 sm:inline-flex"
            >
              {user ? "Dashboard" : "Log in"}
            </Link>
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex h-9 items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {user ? "Open app" : "Get Started"}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative px-6 pb-24 pt-32 md:pt-40">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 opacity-70 [background-image:linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] [background-size:40px_40px]" />
          <div className="absolute left-1/2 top-8 h-[580px] w-full max-w-4xl -translate-x-1/2 bg-[radial-gradient(circle,rgba(79,70,229,0.12)_0%,rgba(255,255,255,0)_62%)]" />
        </div>

        <div className="relative mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            v2.0 is now live
          </p>
          <h1 className="mt-6 max-w-4xl text-balance text-5xl font-extrabold leading-[1.08] tracking-tight md:text-7xl">
            Clear Your Digital Footprint with One Click
          </h1>
          <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-slate-500">
            Delete Threads posts safely with official APIs, quota-aware operations and manual confirmation.
            Keep full control of every deletion batch.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-8 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
            >
              Start deleting free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-8 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <PlayCircle className="h-4 w-4 text-slate-500" />
              View dashboard
            </Link>
          </div>

          <div className="mt-16 w-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50">
            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            </div>
            <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-8">
              <div className="rounded-2xl border border-slate-100 bg-white px-8 py-6 shadow-xl">
                <div className="mx-auto mb-2 h-3 w-3 rounded-full bg-emerald-500" />
                <p className="text-lg font-bold text-slate-900">4,821 Threads Deleted</p>
                <p className="mt-1 text-sm text-slate-500">Operation completed successfully in 12.4s</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-100 bg-slate-50 px-6 py-24">
        <div className="mx-auto w-full max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-4xl font-bold tracking-tight">Why Choose DeleteThreads?</h2>
            <p className="mt-4 text-lg text-slate-500">
              Built for privacy-focused users who want full control, clarity and speed.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-8 transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/60"
              >
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="bg-white px-6 py-24">
        <div className="mx-auto w-full max-w-7xl">
          <div className="text-center">
            <h2 className="text-4xl font-bold tracking-tight">Simple, Transparent Pricing</h2>
            <p className="mt-4 text-lg text-slate-500">Start free, scale when needed.</p>
          </div>
          <div className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={`rounded-2xl border p-8 ${
                  plan.featured
                    ? "relative border-indigo-200 bg-indigo-50/40 shadow-xl shadow-indigo-100"
                    : "border-slate-200 bg-white"
                }`}
              >
                {plan.featured ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold tracking-wide text-white">
                    MOST POPULAR
                  </span>
                ) : null}
                <h3 className={`text-lg font-semibold ${plan.featured ? "text-indigo-700" : "text-slate-900"}`}>
                  {plan.name}
                </h3>
                <div className="mt-2 flex items-end gap-1">
                  <p className="text-4xl font-bold text-slate-900">{plan.price}</p>
                  <p className="pb-1 text-slate-500">/mo</p>
                </div>
                <button
                  type="button"
                  className={`mt-5 w-full rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                    plan.featured
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
                  }`}
                >
                  {plan.cta}
                </button>
                <ul className="mt-7 space-y-3 text-sm text-slate-600">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className={`h-4 w-4 ${plan.featured ? "text-indigo-600" : "text-emerald-600"}`} />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-y border-slate-200 bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-5xl font-bold tracking-tight">Ready to clean up your profile?</h2>
          <p className="mt-4 text-xl text-slate-600">
            Connect your account, run preview, and delete selected content in minutes.
          </p>
          <Link
            href={user ? "/dashboard" : "/login"}
            className="mt-9 inline-flex h-12 items-center justify-center rounded-lg bg-indigo-600 px-9 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Start deleting now
          </Link>
          <p className="mt-4 text-sm text-slate-500">
            Session status: {user ? `active (${user.email})` : "not authenticated"}.
          </p>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-6 text-sm text-slate-500 md:flex-row">
          <div className="flex items-center gap-2 text-slate-900">
            <Image
              src="/delThreadsIcono.svg"
              alt="DeleteThreads logo"
              width={24}
              height={24}
              className="h-6 w-6 rounded"
            />
            <span className="font-semibold">DeleteThreads</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/privacy" className="transition-colors hover:text-indigo-600">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-indigo-600">
              Terms
            </Link>
            <Link href="/data-deletion" className="transition-colors hover:text-indigo-600">
              Data deletion
            </Link>
            <Link href="/deauthorize" className="transition-colors hover:text-indigo-600">
              Deauthorize
            </Link>
          </div>
          <p className="text-xs text-slate-400">(c) 2026 DeleteThreads.</p>
        </div>
      </footer>
    </main>
  );
}
