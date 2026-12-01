"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { removeEntry } from "@/app/(app)/actions";

/** Two taps to delete, so a stray tap never loses a record. */
export function DeleteButton({ table, id, name }: { table: string; id: string; name: string }) {
  const [state, action, pending] = useActionState(removeEntry, {});
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed || pending) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed, pending]);

  return (
    <form action={action} className="flex shrink-0 flex-col items-end">
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      {armed ? (
        // Separate keys: reusing one DOM button would let the first tap submit the form.
        <button key="confirm" type="submit" disabled={pending} autoFocus
          className="h-10 rounded-full bg-alert px-3 text-sm font-bold text-ink">
          {pending ? "Deleting" : "Delete"}
        </button>
      ) : (
        <button key="arm" type="button" onClick={() => setArmed(true)} aria-label={`Delete ${name}`}
          className="grid size-10 place-items-center rounded-full text-muted hover:bg-white/8 hover:text-alert">
          <Trash2 aria-hidden className="size-4" />
        </button>
      )}
      {state.error && <p role="alert" className="max-w-44 text-right text-xs text-alert">{state.error}</p>}
    </form>
  );
}
