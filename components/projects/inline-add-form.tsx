"use client";

import { useActionState, useRef } from "react";
import type { ActionState } from "@/lib/projects/actions";

type Field = {
  name: string;
  placeholder: string;
  required?: boolean;
  grow?: boolean;
};

type Props = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  projectId: string;
  fields: Field[];
  submitLabel: string;
};

/** Inline add-row form that clears its inputs after a successful insert. */
export function InlineAddForm({ action, projectId, fields, submitLabel }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const res = (await action(prev, formData)) ?? {};
      if (!res.error) formRef.current?.reset();
      return res;
    },
    {} as ActionState,
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="project_id" value={projectId} />
        {fields.map((f) => (
          <input
            key={f.name}
            name={f.name}
            placeholder={f.placeholder}
            required={f.required}
            className={`${f.grow ? "flex-1" : ""} rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30`}
          />
        ))}
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Adding…" : submitLabel}
        </button>
      </div>
      {state.error ? (
        <p className="text-sm text-danger">{state.error}</p>
      ) : null}
    </form>
  );
}
