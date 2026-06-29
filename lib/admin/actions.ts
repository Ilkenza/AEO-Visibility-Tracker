"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import type { Database } from "@/lib/database.types";

type Role = Database["public"]["Enums"]["user_role"];
type Plan = Database["public"]["Enums"]["plan_tier"];

const ROLES: Role[] = ["user", "admin"];
const PLANS: Plan[] = ["free", "pro", "agency"];

/**
 * Admin-only: change a user's role and plan (the manual-billing surface).
 * Re-checks admin server-side, then writes via the service-role client.
 */
export async function updateUserAccess(formData: FormData): Promise<void> {
  await requireAdmin();

  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const plan = String(formData.get("plan") ?? "") as Plan;
  if (!userId || !ROLES.includes(role) || !PLANS.includes(plan)) return;

  // RLS admin-bypass (profiles_admin_write) permits cross-tenant updates.
  const { supabase } = await requireAdmin();
  await supabase.from("profiles").update({ role, plan }).eq("id", userId);
  revalidatePath("/admin");
}

/** Admin-only: reset a user's run usage for the current period. */
export async function resetUserUsage(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  if (!userId) return;

  await supabase
    .from("profiles")
    .update({
      runs_used_this_period: 0,
      period_started_at: new Date().toISOString(),
    })
    .eq("id", userId);
  revalidatePath("/admin");
}
