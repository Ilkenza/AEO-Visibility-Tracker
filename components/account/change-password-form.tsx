"use client";

import { useActionState, useRef } from "react";
import { updatePassword, type AccountState } from "@/lib/account/actions";

export function ChangePasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: AccountState, formData: FormData) => {
      const res = await updatePassword(prev, formData);
      if (res.message) formRef.current?.reset();
      return res;
    },
    {} as AccountState,
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <Field name="password" label="New password" type="password" />
      <Field name="confirm" label="Confirm new password" type="password" />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Updating…" : "Update password"}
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

function Field({
  name,
  label,
  type,
}: {
  name: string;
  label: string;
  type: string;
}) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required
        className="w-full max-w-sm rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
    </label>
  );
}
