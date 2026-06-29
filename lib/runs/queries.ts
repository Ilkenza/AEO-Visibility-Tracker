import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import {
  ENGINES,
  type EngineResult,
  type HeadToHeadRow,
  type LatestRun,
  type Mention,
  type QuestionCell,
  type TrendPoint,
} from "@/lib/runs/types";

type Client = SupabaseClient<Database>;

function asMentions(value: unknown): Mention[] {
  return Array.isArray(value) ? (value as Mention[]) : [];
}

/**
 * Loads the most recent completed run for a project and shapes it for the
 * dashboard: per-question cells (grid), head-to-head ranking, and discovered
 * competitors. Returns null when the project has no completed run yet.
 */
export async function getLatestRun(
  supabase: Client,
  projectId: string,
  brandName: string,
): Promise<LatestRun | null> {
  const { data: run } = await supabase
    .from("runs")
    .select("id, visibility_pct, finished_at")
    .eq("project_id", projectId)
    .eq("status", "done")
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!run) return null;

  const { data: results } = await supabase
    .from("run_results")
    .select(
      "question_id, engine, raw_answer, error, brand_mentioned, brand_position, mentions, questions(text)",
    )
    .eq("run_id", run.id);

  // Group results by question to build one grid cell per question.
  const byQuestion = new Map<string, QuestionCell>();
  for (const r of results ?? []) {
    if (!r.question_id) continue;
    const cell =
      byQuestion.get(r.question_id) ??
      ({
        questionId: r.question_id,
        // `questions` comes back as a related object via the join.
        text:
          (r.questions as { text: string } | null)?.text ?? "(deleted question)",
        mentioned: false,
        results: [],
      } satisfies QuestionCell);

    const engineResult: EngineResult = {
      engine: r.engine,
      rawAnswer: r.raw_answer,
      error: r.error,
      brandMentioned: r.brand_mentioned,
      brandPosition: r.brand_position,
      mentions: asMentions(r.mentions),
    };
    cell.results.push(engineResult);
    if (r.brand_mentioned) cell.mentioned = true;
    byQuestion.set(r.question_id, cell);
  }
  const cells = [...byQuestion.values()];

  // Head-to-head: brand + competitors by # of questions they appear in.
  const brandQuestions = cells.filter((c) => c.mentioned).length;
  const competitorCounts = new Map<string, number>();
  for (const cell of cells) {
    const competitorsInCell = new Set<string>();
    for (const result of cell.results) {
      for (const m of result.mentions) {
        if (m.category === "competitor") competitorsInCell.add(m.name);
      }
    }
    for (const name of competitorsInCell) {
      competitorCounts.set(name, (competitorCounts.get(name) ?? 0) + 1);
    }
  }
  const headToHead: HeadToHeadRow[] = [
    { name: brandName, isBrand: true, count: brandQuestions },
    ...[...competitorCounts.entries()].map(([name, count]) => ({
      name,
      isBrand: false,
      count,
    })),
  ].sort((a, b) => b.count - a.count);

  // Discovered competitors: untracked brands the judge flagged, by frequency.
  const discoveredCounts = new Map<string, number>();
  for (const cell of cells) {
    for (const result of cell.results) {
      for (const m of result.mentions) {
        if (m.category === "discovered") {
          discoveredCounts.set(m.name, (discoveredCounts.get(m.name) ?? 0) + 1);
        }
      }
    }
  }
  const discovered = [...discoveredCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Keep each cell's engine results in a stable order.
  for (const cell of cells) {
    cell.results.sort(
      (a, b) => ENGINES.indexOf(a.engine) - ENGINES.indexOf(b.engine),
    );
  }

  return {
    id: run.id,
    visibilityPct: run.visibility_pct,
    finishedAt: run.finished_at,
    cells,
    headToHead,
    discovered,
  };
}

/** Visibility % across completed runs over time (oldest first). */
export async function getTrend(
  supabase: Client,
  projectId: string,
): Promise<TrendPoint[]> {
  const { data } = await supabase
    .from("runs")
    .select("finished_at, visibility_pct")
    .eq("project_id", projectId)
    .eq("status", "done")
    .order("finished_at", { ascending: true });

  return (data ?? [])
    .filter((r) => r.finished_at != null && r.visibility_pct != null)
    .map((r) => ({
      finishedAt: r.finished_at as string,
      visibilityPct: r.visibility_pct as number,
    }));
}

/** Latest visibility % + a short series per project, for the dashboard cards. */
export async function getProjectsTrends(
  supabase: Client,
): Promise<Map<string, TrendPoint[]>> {
  const { data } = await supabase
    .from("runs")
    .select("project_id, finished_at, visibility_pct")
    .eq("status", "done")
    .order("finished_at", { ascending: true });

  const map = new Map<string, TrendPoint[]>();
  for (const r of data ?? []) {
    if (r.finished_at == null || r.visibility_pct == null) continue;
    const series = map.get(r.project_id) ?? [];
    series.push({
      finishedAt: r.finished_at,
      visibilityPct: r.visibility_pct,
    });
    map.set(r.project_id, series);
  }
  return map;
}
