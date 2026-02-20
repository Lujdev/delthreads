import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | DelThreads",
  description: "Privacy policy placeholder for DelThreads.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-12 md:px-10">
      <h1 className="hero-outline text-4xl font-extrabold tracking-tight md:text-5xl">Privacy Policy</h1>
      <section className="paper-card rounded-2xl border border-border/70 p-6 text-sm leading-7 text-muted-foreground">
        <p>
          DelThreads uses your authenticated account to connect with Threads, preview posts, and execute
          deletion actions you explicitly confirm.
        </p>
        <p className="mt-4">
          We only process data required to provide the service workflow. Sensitive credentials are stored
          server-side and should never be exposed in client code.
        </p>
        <p className="mt-4">
          This is a temporary placeholder page for app verification and will be replaced with a complete
          legal privacy policy before production launch.
        </p>
      </section>
    </main>
  );
}
