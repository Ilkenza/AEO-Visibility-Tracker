"use client";

import { useActionState } from "react";
import { startRun, type RunState } from "@/lib/runs/actions";

export function RunButton({
  projectId,
  canRun,
}: {
  projectId: string;
  canRun: boolean;
}) {
  const [state, formAction, pending] = useActionState<RunState, FormData>(
    startRun,
    {},
  );

  return (
    <div className="flex items-center gap-3">
      {state.error ? (
        <span className="text-sm text-danger">{state.error}</span>
      ) : state.visibilityPct !== undefined ? (
        <span className="text-sm text-success">
          Done · {state.visibilityPct}% visible
        </span>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="project_id" value={projectId} />
        <button
          type="submit"
          disabled={pending || !canRun}
          title={canRun ? undefined : "Run quota reached for this period"}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Running…" : "Run check"}
        </button>
      </form>
    </div>
  );
}
