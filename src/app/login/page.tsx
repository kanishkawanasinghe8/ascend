import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { APP_NAME, DEMO_MODE } from "@/lib/config";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ confirm?: string }> }) {
  const { confirm } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">{APP_NAME}</h1>
      <p className="mt-2 mb-6 text-muted">Your food, training, money and targets in one place.</p>
      {confirm === "failed" && (
        <p role="alert" className="mb-4 text-sm text-alert">
          That link could not sign you in. If your email is already confirmed, sign in below.
        </p>
      )}
      <div className="card"><LoginForm /></div>
      {DEMO_MODE && <Link href="/" className="btn btn-quiet mt-4">View sample data</Link>}
    </main>
  );
}
