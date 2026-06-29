"use client";

import { useActionState } from "react";
import { updateProject, type ActionState } from "@/lib/projects/actions";

type Project = {
  id: string;
  name: string;
  brand_name: string;
  brand_aliases: string[];
  niche: string | null;
};

export function BrandSettingsForm({ project }: { project: Project }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    updateProject,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="project_id" value={project.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Project name" defaultValue={project.name} required />
        <Field
          name="brand_name"
          label="Brand name"
          defaultValue={project.brand_name}
          required
        />
        <Field
          name="brand_aliases"
          label="Brand aliases (comma-separated)"
          defaultValue={project.brand_aliases.join(", ")}
        />
        <Field name="niche" label="Niche" defaultValue={project.niche ?? ""} />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {state.error ? (
          <span className="text-sm text-danger">{state.error}</span>
        ) : state.ok ? (
          <span className="text-sm text-success">Saved.</span>
        ) : null}
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  required,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <label className="space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
    </label>
  );
}
