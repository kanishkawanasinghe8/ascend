"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/(app)/actions";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  children: React.ReactNode;
  className?: string;
  buttonClassName?: string;
  resetOnSave?: boolean;
};

export function ActionForm({ action, submit, children, className = "", buttonClassName = "btn btn-primary w-full", resetOnSave = true }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.savedAt && resetOnSave) ref.current?.reset();
  }, [state.savedAt, resetOnSave]);

  return (
    <form
      ref={ref}
      action={formAction}
      // Submitting this way keeps what was typed when saving fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className={className}
    >
      {children}
      <button type="submit" disabled={pending} className={buttonClassName}>
        {pending ? "Saving" : submit}
      </button>
      <p aria-live="polite" className={`col-span-full text-sm ${state.error ? "text-alert" : "sr-only"}`}>
        {state.error ?? (state.savedAt ? "Saved" : "")}
      </p>
    </form>
  );
}
