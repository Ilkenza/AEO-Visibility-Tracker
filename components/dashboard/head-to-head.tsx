import type { HeadToHeadRow } from "@/lib/runs/types";

/** Ranked brand-vs-competitors bars by # of questions mentioned in the run. */
export function HeadToHead({
  rows,
  totalQuestions,
}: {
  rows: HeadToHeadRow[];
  totalQuestions: number;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No data yet.</p>;
  }
  const max = Math.max(totalQuestions, 1);

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => {
        const pct = Math.round((row.count / max) * 100);
        return (
          <li key={`${row.isBrand}-${row.name}`} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span
                className={row.isBrand ? "font-medium text-foreground" : "text-muted-foreground"}
              >
                {row.name}
                {row.isBrand ? (
                  <span className="ml-2 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    You
                  </span>
                ) : null}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {row.count}/{totalQuestions}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${row.isBrand ? "bg-primary" : "bg-muted-foreground/50"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
