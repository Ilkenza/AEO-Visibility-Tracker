"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";

export type RunState = {
  error?: string;
  runId?: string;
  visibilityPct?: number;
};

/**
 * Invokes the `run-check` Edge Function with the user's JWT (so RLS + ownership
 * hold inside the function). The Edge Function returns HTTP 200 with
 * `{ ok: false, error }` for handled cases (quota, no questions, not found) and
 * a non-2xx for unexpected failures.
 */
export async function startRun(
  _prev: RunState,
  formData: FormData,
): Promise<RunState> {
  const { supabase } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  if (!projectId) return { error: "Missing project." };

  const { data, error } = await supabase.functions.invoke("run-check", {
    body: { project_id: projectId },
  });

  if (error) {
    let message = error.message ?? "Run failed to start.";
    // FunctionsHttpError carries the response in `context`.
    const context = (error as { context?: { json?: () => Promise<unknown> } })
      .context;
    if (context?.json) {
      try {
        const body = (await context.json()) as { error?: string };
        if (body?.error) message = body.error;
      } catch {
        // keep the default message
      }
    }
    return { error: message };
  }

  if (data && data.ok === false) {
    return { error: data.error ?? "Run failed." };
  }

  revalidatePath(`/project/${projectId}`);
  return { runId: data?.run_id, visibilityPct: data?.visibility_pct };
}
