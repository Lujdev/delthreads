import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Data Deletion Instructions | DelThreads",
  description: "User data deletion instructions for DelThreads.",
};

export default function DataDeletionPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-12 md:px-10">
      <h1 className="hero-outline text-4xl font-extrabold tracking-tight md:text-5xl">Data Deletion Instructions</h1>
      <section className="paper-card rounded-2xl border border-border/70 p-6 text-sm leading-7 text-muted-foreground">
        <p>To request deletion of your DelThreads data, follow these steps:</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          <li>Send a deletion request from the email address linked to your account.</li>
          <li>
            Include your Threads username and the subject line &quot;DelThreads Data Deletion Request&quot;.
          </li>
          <li>We will confirm the request and process account data removal.</li>
        </ol>
        <p className="mt-4">
          This is a temporary placeholder page for platform configuration and will be updated with a formal
          policy and support channel details.
        </p>
      </section>
    </main>
  );
}
