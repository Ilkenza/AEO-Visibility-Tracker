import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  incrementUsage,
  loadAndResetQuota,
  runProjectPipeline,
  type NamedEntity,
} from "../_shared/pipeline.ts";

/**
 * run-check — the core Run pipeline (PRD/SOW Milestone 4), MANUAL trigger.
 *
 * Invoked from the Next.js Server Action with the user's JWT (verify_jwt=true).
 * Ownership is enforced via an RLS-scoped client; the heavy lifting (providers,
 * judge, persistence, visibility snapshot) is delegated to the shared pipeline
 * so the weekly `scheduled-runner` runs identical logic. Quota is enforced
 * before any work.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok");

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ ok: false, error: "Missing authorization." }, 401);

  let projectId: string;
  try {
    ({ project_id: projectId } = await req.json());
  } catch {
    return json({ ok: false, error: "Invalid request body." }, 400);
  }
  if (!projectId) return json({ ok: false, error: "project_id is required." }, 400);

  // RLS-scoped client (acts as the user) for ownership-checked reads.
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  // Service-role client for trusted writes (ownership already verified).
  const admin: SupabaseClient = createClient(supabaseUrl, serviceKey);

  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user) return json({ ok: false, error: "Not authenticated." }, 401);

  // Ownership enforced by RLS — a non-owner gets no row.
  const { data: project } = await userClient
    .from("projects")
    .select("id, brand_name, brand_aliases")
    .eq("id", projectId)
    .single();
  if (!project) return json({ ok: false, error: "Project not found." });

  // ---- Quota (reset period if older than 30 days) -----------------------
  const quota = await loadAndResetQuota(admin, user.id);
  if (!quota) return json({ ok: false, error: "Profile not found." });
  if (quota.used >= quota.quota) {
    return json({
      ok: false,
      error: `Run quota reached (${quota.used}/${quota.quota}). It resets after your monthly period.`,
    });
  }

  // ---- Inputs -----------------------------------------------------------
  const [{ data: questions }, { data: competitorRows }] = await Promise.all([
    userClient
      .from("questions")
      .select("id, text")
      .eq("project_id", projectId)
      .eq("is_active", true),
    userClient.from("competitors").select("name, aliases").eq("project_id", projectId),
  ]);

  const activeQuestions = questions ?? [];
  if (activeQuestions.length === 0) {
    return json({ ok: false, error: "Add at least one active question before running." });
  }

  const brand: NamedEntity = {
    name: project.brand_name,
    aliases: project.brand_aliases ?? [],
  };
  const competitors: NamedEntity[] = (competitorRows ?? []).map((c) => ({
    name: c.name,
    aliases: c.aliases ?? [],
  }));

  // ---- Execute ----------------------------------------------------------
  try {
    const { runId, visibilityPct } = await runProjectPipeline(admin, {
      projectId,
      brand,
      competitors,
      activeQuestions,
      trigger: "manual",
    });
    await incrementUsage(admin, user.id, quota.used, quota.periodStartedAt);
    return json({ ok: true, run_id: runId, visibility_pct: visibilityPct });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return json({ ok: false, error: message }, 500);
  }
});
