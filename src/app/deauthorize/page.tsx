import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Deauthorization Callback | DelThreads",
  description: "Deauthorization callback information for DelThreads.",
};

export default function DeauthorizePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-12 md:px-10">
      <h1 className="hero-outline text-4xl font-extrabold tracking-tight md:text-5xl">
        Deauthorization Callback
      </h1>
      <section className="paper-card rounded-2xl border border-border/70 p-6 text-sm leading-7 text-muted-foreground">
        <p>
          This endpoint is reserved for deauthorization callback configuration in external platforms.
        </p>
        <p className="mt-4">
          For user support and account data requests, please use the data deletion instructions page.
        </p>
      </section>
    </main>
  );
}
