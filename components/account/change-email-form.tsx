"use client";

import { useActionState } from "react";
import { updateEmail, type AccountState } from "@/lib/account/actions";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [state, formAction, pending] = useActionState<AccountState, FormData>(
    updateEmail,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Email address</span>
        <input
          name="email"
          type="email"
          required
          defaultValue={currentEmail}
          className="w-full max-w-sm rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Update email"}
        </button>
        {state.error ? (
          <span className="text-sm text-danger">{state.error}</span>
        ) : state.message ? (
          <span className="text-sm text-success">{state.message}</span>
        ) : null}
      </div>
    </form>
  );
}
