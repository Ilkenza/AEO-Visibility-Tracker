import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth/guards";
import { getPlanLimits, getRunQuota } from "@/lib/quota";
import { RunButton } from "@/components/runs/run-button";
import {
  deleteCompetitor,
  deleteProject,
  deleteQuestion,
  setAutoWeekly,
  toggleQuestion,
} from "@/lib/projects/actions";
import { Tabs } from "@/components/ui/tabs";
import { BrandSettingsForm } from "@/components/projects/brand-settings-form";
import { InlineAddForm } from "@/components/projects/inline-add-form";
import { addCompetitor, addQuestion } from "@/lib/projects/actions";
import { getLatestRun, getTrend } from "@/lib/runs/queries";
import { VisibilityGrid } from "@/components/dashboard/visibility-grid";
import { HeadToHead } from "@/components/dashboard/head-to-head";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { DiscoveredPanel } from "@/components/dashboard/discovered-panel";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (!project) notFound();

  const [{ data: competitors }, { data: questions }, limits, latestRun, trend] =
    await Promise.all([
      supabase
        .from("competitors")
        .select("*")
        .eq("project_id", id)
        .order("created_at"),
      supabase
        .from("questions")
        .select("*")
        .eq("project_id", id)
        .order("created_at"),
      getPlanLimits(supabase, profile.plan),
      getLatestRun(supabase, id, project.brand_name),
      getTrend(supabase, id),
    ]);

  const comps = competitors ?? [];
  const qs = questions ?? [];
  const activeCount = qs.filter((q) => q.is_active).length;
  const runQuota = getRunQuota(profile.runs_used_this_period, limits);

  // Discovered competitors, minus anything already tracked (brand or competitor).
  const tracked = new Set<string>(
    [
      project.brand_name,
      ...(project.brand_aliases ?? []),
      ...comps.flatMap((c) => [c.name, ...c.aliases]),
    ].map((n) => n.toLowerCase()),
  );
  const discovered = (latestRun?.discovered ?? []).filter(
    (d) => !tracked.has(d.name.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dashboard"
        className="text-sm text-muted-foreground transition hover:text-foreground"
      >
        ← Projects
      </Link>

      {/* Header */}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {project.brand_name}
            {project.niche ? ` · ${project.niche}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-3">
            {/* Weekly auto-run toggle */}
            <form action={setAutoWeekly}>
              <input type="hidden" name="project_id" value={project.id} />
              <input
                type="hidden"
                name="next"
                value={(!project.auto_weekly).toString()}
              />
              <button
                type="submit"
                className={`rounded-lg border px-3 py-2 text-sm transition ${
                  project.auto_weekly
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                Weekly auto-run: {project.auto_weekly ? "On" : "Off"}
              </button>
            </form>
            <RunButton projectId={project.id} canRun={runQuota.canRun} />
          </div>
          <p className="text-xs text-muted-foreground">
            {runQuota.used} / {runQuota.quota} runs used this period
          </p>
        </div>
      </div>

      {/* Overview — latest run */}
      {latestRun ? (
        <div className="mt-8 space-y-6">
          <div className="grid gap-6 md:grid-cols-[200px_1fr]">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Visibility
              </p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">
                {latestRun.visibilityPct ?? 0}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                mentioned in {latestRun.cells.filter((c) => c.mentioned).length}{" "}
                of {latestRun.cells.length} questions
                {latestRun.finishedAt
                  ? ` · ${new Date(latestRun.finishedAt).toLocaleDateString()}`
                  : ""}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Questions</h2>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-success/70" /> Mentioned
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-muted" /> Not mentioned
                  </span>
                </div>
              </div>
              <p className="mb-3 mt-1 text-xs text-muted-foreground">
                1 square = 1 question · click to see each engine&apos;s answer
              </p>
              <VisibilityGrid cells={latestRun.cells} />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-sm font-medium">Head-to-head</h2>
              <HeadToHead
                rows={latestRun.headToHead}
                totalQuestions={latestRun.cells.length}
              />
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-sm font-medium">Visibility trend</h2>
              <TrendChart points={trend} />
            </div>
          </div>

          <DiscoveredPanel rows={discovered} projectId={project.id} />
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No runs yet. Add questions and competitors below, then click{" "}
            <span className="font-medium text-foreground">Run check</span> to
            measure your AI visibility.
          </p>
        </div>
      )}

      {/* Settings tabs */}
      <div className="mt-12">
        <Tabs
          tabs={[
            {
              id: "brand",
              label: "Brand",
              content: <BrandSettingsForm project={project} />,
            },
            {
              id: "competitors",
              label: `Competitors (${comps.length})`,
              content: (
                <div className="space-y-5">
                  <InlineAddForm
                    action={addCompetitor}
                    projectId={project.id}
                    submitLabel="Add"
                    fields={[
                      { name: "name", placeholder: "Competitor name", required: true, grow: true },
                      { name: "aliases", placeholder: "Aliases (comma-separated)", grow: true },
                    ]}
                  />
                  {comps.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No competitors yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border rounded-lg border border-border">
                      {comps.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-medium">{c.name}</p>
                            {c.aliases.length > 0 ? (
                              <p className="text-xs text-muted-foreground">
                                {c.aliases.join(", ")}
                              </p>
                            ) : null}
                          </div>
                          <form action={deleteCompetitor}>
                            <input type="hidden" name="competitor_id" value={c.id} />
                            <input type="hidden" name="project_id" value={project.id} />
                            <button
                              type="submit"
                              className="text-sm text-muted-foreground transition hover:text-danger"
                            >
                              Remove
                            </button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ),
            },
            {
              id: "questions",
              label: `Questions (${qs.length})`,
              content: (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      {activeCount} active
                      {limits ? ` · ${qs.length} / ${limits.max_questions} used` : ""}
                    </p>
                  </div>
                  <InlineAddForm
                    action={addQuestion}
                    projectId={project.id}
                    submitLabel="Add"
                    fields={[
                      {
                        name: "text",
                        placeholder: "e.g. What's the best Webflow agency in Serbia?",
                        required: true,
                        grow: true,
                      },
                    ]}
                  />
                  {qs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No questions yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border rounded-lg border border-border">
                      {qs.map((q) => (
                        <li
                          key={q.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <p
                            className={`text-sm ${q.is_active ? "" : "text-muted-foreground line-through"}`}
                          >
                            {q.text}
                          </p>
                          <div className="flex shrink-0 items-center gap-3">
                            <form action={toggleQuestion}>
                              <input type="hidden" name="question_id" value={q.id} />
                              <input type="hidden" name="project_id" value={project.id} />
                              <input
                                type="hidden"
                                name="next"
                                value={(!q.is_active).toString()}
                              />
                              <button
                                type="submit"
                                className="text-xs text-muted-foreground transition hover:text-foreground"
                              >
                                {q.is_active ? "Deactivate" : "Activate"}
                              </button>
                            </form>
                            <form action={deleteQuestion}>
                              <input type="hidden" name="question_id" value={q.id} />
                              <input type="hidden" name="project_id" value={project.id} />
                              <button
                                type="submit"
                                className="text-xs text-muted-foreground transition hover:text-danger"
                              >
                                Delete
                              </button>
                            </form>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Danger zone */}
      <div className="mt-12 rounded-xl border border-danger/30 bg-danger/5 p-5">
        <h2 className="text-sm font-medium text-danger">Delete project</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Permanently delete this project and all its questions, competitors, and
          runs.
        </p>
        <form action={deleteProject} className="mt-3">
          <input type="hidden" name="project_id" value={project.id} />
          <button
            type="submit"
            className="rounded-lg border border-danger/40 px-4 py-2 text-sm text-danger transition hover:bg-danger/10"
          >
            Delete project
          </button>
        </form>
      </div>
    </div>
  );
}
