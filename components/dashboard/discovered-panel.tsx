import { addDiscoveredCompetitor } from "@/lib/projects/actions";
import type { DiscoveredRow } from "@/lib/runs/types";

/**
 * Untracked brands the judge surfaced in the latest run, with frequency and a
 * one-click "Add to tracking" (PRD/SOW Milestone 9). Renders nothing when there
 * are none — the caller controls placement.
 */
export function DiscoveredPanel({
  rows,
  projectId,
}: {
  rows: DiscoveredRow[];
  projectId: string;
}) {
  if (rows.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-medium">Discovered competitors</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Brands the AI mentioned that you&apos;re not tracking yet.
      </p>
      <ul className="flex flex-wrap gap-2">
        {rows.map((d) => (
          <li
            key={d.name}
            className="flex items-center gap-2 rounded-lg border border-border bg-background py-1.5 pl-3 pr-1.5"
          >
            <span className="text-sm">{d.name}</span>
            <span className="text-xs text-muted-foreground">
              {d.count} mention{d.count === 1 ? "" : "s"}
            </span>
            <form action={addDiscoveredCompetitor}>
              <input type="hidden" name="project_id" value={projectId} />
              <input type="hidden" name="name" value={d.name} />
              <button
                type="submit"
                className="rounded-md bg-primary/15 px-2 py-1 text-xs font-medium text-primary transition hover:bg-primary/25"
              >
                + Track
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
