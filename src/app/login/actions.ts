"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string; email?: string };

export async function authenticate(_: AuthState, form: FormData): Promise<AuthState> {
  if (DEMO_MODE) return { error: "Connect Supabase to sign in." };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  if (form.get("intent") === "signup") {
    if (password.length < 8) return { error: "Use at least 8 characters for your password.", email };
    const origin = (await headers()).get("origin") ?? "";
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) return { error: error.message, email };
    if (!data.session) return { message: "Check your email and open the confirmation link.", email };
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message, email };
  }
  redirect("/");
}
