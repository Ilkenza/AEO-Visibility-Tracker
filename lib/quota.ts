import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

type Client = SupabaseClient<Database>;
type Plan = Database["public"]["Enums"]["plan_tier"];
export type PlanLimits = Database["public"]["Tables"]["plan_limits"]["Row"];

export type LimitCheck = { ok: true } | { ok: false; message: string };

const PLAN_NAME: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
  agency: "Agency",
};

/** Loads the row of limits for a plan from plan_limits. */
export async function getPlanLimits(
  supabase: Client,
  plan: Plan,
): Promise<PlanLimits | null> {
  const { data } = await supabase
    .from("plan_limits")
    .select("*")
    .eq("plan", plan)
    .single();
  return data;
}

/** Enforces max_projects (per account). Count is RLS-scoped to the user. */
export async function assertCanCreateProject(
  supabase: Client,
  plan: Plan,
): Promise<LimitCheck> {
  const limits = await getPlanLimits(supabase, plan);
  if (!limits) return { ok: true };
  const { count } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true });
  if ((count ?? 0) >= limits.max_projects) {
    return {
      ok: false,
      message: `Your ${PLAN_NAME[plan]} plan allows ${limits.max_projects} project${limits.max_projects === 1 ? "" : "s"}. Upgrade to add more.`,
    };
  }
  return { ok: true };
}

/** Enforces max_questions (per project). */
export async function assertCanAddQuestion(
  supabase: Client,
  plan: Plan,
  projectId: string,
): Promise<LimitCheck> {
  const limits = await getPlanLimits(supabase, plan);
  if (!limits) return { ok: true };
  const { count } = await supabase
    .from("questions")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);
  if ((count ?? 0) >= limits.max_questions) {
    return {
      ok: false,
      message: `Your ${PLAN_NAME[plan]} plan allows ${limits.max_questions} questions per project. Upgrade to add more.`,
    };
  }
  return { ok: true };
}

export type RunQuota = {
  used: number;
  quota: number;
  remaining: number;
  canRun: boolean;
};

/**
 * Read-only run-quota snapshot for UI display. The authoritative check + the
 * monthly period reset live in the `run-check` Edge Function (Phase 4).
 */
export function getRunQuota(
  runsUsed: number,
  limits: PlanLimits | null,
): RunQuota {
  const quota = limits?.monthly_run_quota ?? 0;
  const remaining = Math.max(0, quota - runsUsed);
  return { used: runsUsed, quota, remaining, canRun: remaining > 0 };
}
