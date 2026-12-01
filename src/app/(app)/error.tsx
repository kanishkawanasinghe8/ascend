"use client";

export default function ErrorScreen() {
  return (
    <section className="card">
      <h1 className="text-xl font-semibold">Your data did not load</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Check your connection and try again. On a new setup, confirm that the database migration has been run in Supabase.
      </p>
      <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.reload()}>Try again</button>
    </section>
  );
}
