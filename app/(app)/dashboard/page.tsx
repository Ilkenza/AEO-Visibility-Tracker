import Link from "next/link";
import { requireProfile } from "@/lib/auth/guards";
import { getPlanLimits } from "@/lib/quota";
import { getProjectsTrends } from "@/lib/runs/queries";
import { ProjectCreateForm } from "@/components/projects/project-create-form";
import { Sparkline } from "@/components/dashboard/sparkline";

export default async function DashboardPage() {
  const { supabase, profile } = await requireProfile();

  const [{ data: projects }, limits, trends] = await Promise.all([
    supabase
      .from("projects")
      .select(
        "id, name, brand_name, niche, created_at, questions(count), competitors(count)",
      )
      .order("created_at", { ascending: false }),
    getPlanLimits(supabase, profile.plan),
    getProjectsTrends(supabase),
  ]);

  const list = projects ?? [];
  const atLimit = limits ? list.length >= limits.max_projects : false;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {limits
              ? `${list.length} of ${limits.max_projects} projects used on the ${profile.plan} plan`
              : `${list.length} projects`}
          </p>
        </div>
        <ProjectCreateForm disabled={atLimit} />
      </div>

      {atLimit ? (
        <p className="mt-4 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
          You&apos;ve reached your plan&apos;s project limit. Contact an admin to
          upgrade.
        </p>
      ) : null}

      {list.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No projects yet. Create your first project to start tracking AI
            visibility.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const questionCount = p.questions?.[0]?.count ?? 0;
            const competitorCount = p.competitors?.[0]?.count ?? 0;
            const series = trends.get(p.id) ?? [];
            const latestPct = series.at(-1)?.visibilityPct;
            return (
              <Link
                key={p.id}
                href={`/project/${p.id}`}
                className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-medium group-hover:text-primary">
                      {p.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {p.brand_name}
                      {p.niche ? ` · ${p.niche}` : ""}
                    </p>
                  </div>
                  {latestPct !== undefined ? (
                    <span className="shrink-0 text-2xl font-semibold tabular-nums">
                      {latestPct}%
                    </span>
                  ) : null}
                </div>
                {series.length > 0 ? (
                  <div className="mt-3">
                    <Sparkline values={series.map((s) => s.visibilityPct)} />
                  </div>
                ) : null}
                <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                  <span>{questionCount} questions</span>
                  <span>{competitorCount} competitors</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
