import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | DelThreads",
  description: "Terms of service placeholder for DelThreads.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-12 md:px-10">
      <h1 className="hero-outline text-4xl font-extrabold tracking-tight md:text-5xl">Terms of Service</h1>
      <section className="paper-card rounded-2xl border border-border/70 p-6 text-sm leading-7 text-muted-foreground">
        <p>
          DelThreads is provided as-is for managing Threads post preview and deletion workflows on accounts
          you authorize.
        </p>
        <p className="mt-4">
          You are responsible for actions performed through your account, including post deletions confirmed
          from the dashboard.
        </p>
        <p className="mt-4">
          This is a temporary placeholder page for app verification and will be replaced with complete terms
          before production launch.
        </p>
      </section>
    </main>
  );
}
