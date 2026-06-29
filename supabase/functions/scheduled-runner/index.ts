import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  incrementUsage,
  loadAndResetQuota,
  runProjectPipeline,
} from "../_shared/pipeline.ts";

/**
 * scheduled-runner — weekly auto-run (PRD/SOW Milestone 8).
 *
 * Invoked by pg_cron (via pg_net) with the project's service-role key in the
 * Authorization header. Deployed with verify_jwt=true so the gateway validates
 * the JWT signature; we additionally require the `service_role` claim so anon
 * callers can't trigger runs. Iterates every `auto_weekly` project, and for
 * each owner within quota with active questions, runs the shared pipeline with
 * trigger='scheduled' and increments usage. Failures are isolated per project.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/** Reads the role claim from a (gateway-validated) JWT without re-verifying. */
function isServiceRole(token: string): boolean {
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return decoded.role === "service_role";
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok");

  const token = (req.headers.get("Authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  if (!isServiceRole(token)) {
    return json({ ok: false, error: "Forbidden — service role required." }, 403);
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: projects } = await admin
    .from("projects")
    .select("id, owner_id, brand_name, brand_aliases")
    .eq("auto_weekly", true);

  const results: Array<Record<string, unknown>> = [];

  for (const project of projects ?? []) {
    const quota = await loadAndResetQuota(admin, project.owner_id);
    if (!quota) {
      results.push({ project: project.id, skipped: "no_profile" });
      continue;
    }
    if (quota.used >= quota.quota) {
      results.push({ project: project.id, skipped: "quota_reached" });
      continue;
    }

    const [{ data: questions }, { data: competitorRows }] = await Promise.all([
      admin
        .from("questions")
        .select("id, text")
        .eq("project_id", project.id)
        .eq("is_active", true),
      admin.from("competitors").select("name, aliases").eq("project_id", project.id),
    ]);

    if (!questions || questions.length === 0) {
      results.push({ project: project.id, skipped: "no_active_questions" });
      continue;
    }

    try {
      const { runId, visibilityPct } = await runProjectPipeline(admin, {
        projectId: project.id,
        brand: {
          name: project.brand_name,
          aliases: project.brand_aliases ?? [],
        },
        competitors: (competitorRows ?? []).map((c) => ({
          name: c.name,
          aliases: c.aliases ?? [],
        })),
        activeQuestions: questions,
        trigger: "scheduled",
      });
      await incrementUsage(admin, project.owner_id, quota.used, quota.periodStartedAt);
      results.push({ project: project.id, run_id: runId, visibility_pct: visibilityPct });
    } catch (e) {
      results.push({
        project: project.id,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  return json({ ok: true, projects: (projects ?? []).length, results });
});
