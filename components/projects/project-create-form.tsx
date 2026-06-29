"use client";

import { useActionState, useState } from "react";
import { createProject, type ActionState } from "@/lib/projects/actions";

export function ProjectCreateForm({ disabled }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createProject,
    {},
  );

  if (disabled) return null;

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
      >
        + New project
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-xl border border-border bg-card p-5"
    >
      <h2 className="font-medium">New project</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="name" label="Project name" placeholder="Acme — Serbia" required />
        <Input name="brand_name" label="Brand name" placeholder="Acme" required />
        <Input
          name="brand_aliases"
          label="Brand aliases (comma-separated)"
          placeholder="Acme Inc, Acme.io"
        />
        <Input name="niche" label="Niche" placeholder="Webflow agencies in Serbia" />
      </div>
      {state.error ? (
        <p className="text-sm text-danger">{state.error}</p>
      ) : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create project"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Input({
  name,
  label,
  placeholder,
  required,
}: {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
    </label>
  );
}
