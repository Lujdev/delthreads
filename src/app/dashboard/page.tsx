import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ListChecks } from "lucide-react";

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
  const identity = account?.username ? `@${account.username}` : user.email ?? "Signed user";
  const initials = (user.email ?? "DT")
    .split("@")[0]
    .split(/[\W_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((chunk) => chunk[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(191,219,254,0.2),transparent_35%),#ffffff] text-slate-900 md:grid md:grid-cols-[16rem_1fr]">
      <aside className="border-b border-slate-200/80 bg-slate-50/85 px-4 py-5 backdrop-blur md:sticky md:top-0 md:h-screen md:self-start md:overflow-y-auto md:border-r md:border-b-0 md:px-5 md:py-7">
        <div className="flex h-full flex-col">
          <div className="mb-7 flex items-center gap-3 px-2">
            <Image
              src="/delThreadsIcono.svg"
              alt="DeleteThreads logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded"
            />
            <p className="text-sm font-semibold tracking-tight">DeleteThreads</p>
          </div>

          <nav className="space-y-1 px-2">
            <span className="flex items-center rounded-lg bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 ring-1 ring-blue-100">
              Dashboard
            </span>
          </nav>

          <div className="mt-auto space-y-4 border-t border-slate-200/80 px-2 pt-5">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                {initials || "DT"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{identity}</p>
                <p className="text-xs text-slate-500">{isConnected ? "Threads connected" : "Connect pending"}</p>
              </div>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <section className="px-6 py-8 md:px-16 md:py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
          <header className="sticky top-3 z-20 rounded-2xl border border-slate-200/70 bg-white/90 px-5 py-4 shadow-sm backdrop-blur md:flex md:items-end md:justify-between md:gap-5">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
              <p className="mt-2 text-base text-slate-400">Overview of your deletion activity.</p>
            </div>
          </header>

          <section className="grid gap-6 md:grid-cols-3">
            <article>
              <p className="text-sm font-medium text-slate-500">Connected account</p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight">{isConnected ? "1" : "0"}</p>
              <p className="mt-1 text-sm text-slate-500">{isConnected ? identity : "No account linked yet"}</p>
            </article>
            <article>
              <p className="text-sm font-medium text-slate-500">Deletion mode</p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight">3</p>
              <p className="mt-1 text-sm text-slate-500">Publication, repost, reply</p>
            </article>
            <article>
              <p className="text-sm font-medium text-slate-500">Preview cap</p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight">1000</p>
              <p className="mt-1 text-sm text-slate-500">Results per run</p>
            </article>
          </section>

          {params.message ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
              {params.message}
            </p>
          ) : null}

          <section className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <a
              href="/api/threads/connect"
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <ListChecks className="h-4 w-4" />
              {isConnected ? "Reconnect Threads" : "Connect Threads"}
            </a>
            <Link
              href="/"
              className="inline-flex items-center rounded-md border border-transparent px-2 py-2 font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              Home
            </Link>
          </section>

          <ThreadsPreviewPanel connected={isConnected} />
        </div>
      </section>
    </main>
  );
}
