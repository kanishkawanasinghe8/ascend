"use client";

import { useActionState } from "react";
import { authenticate } from "./actions";
import { Field } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, {});
  return (
    <form action={action} className="grid gap-4">
      <Field label="Email">
        <input key={state.email} type="email" name="email" required autoComplete="email" defaultValue={state.email} className="field" />
      </Field>
      <Field label="Password"><input type="password" name="password" required autoComplete="current-password" className="field" /></Field>
      <button type="submit" name="intent" value="signin" disabled={pending} className="btn btn-primary">Sign in</button>
      <button type="submit" name="intent" value="signup" disabled={pending} className="btn btn-quiet">Create account</button>
      <p aria-live="polite" className={`text-sm ${state.error ? "text-alert" : "text-mint"}`}>{state.error ?? state.message}</p>
    </form>
  );
}
