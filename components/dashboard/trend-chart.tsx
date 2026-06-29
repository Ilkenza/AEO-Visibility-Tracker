import type { TrendPoint } from "@/lib/runs/types";

/** Visibility % over time — hand-rolled SVG line chart (no chart deps). */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  if (points.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No runs yet — the trend appears after your first completed run.
      </p>
    );
  }

  const width = 640;
  const height = 200;
  const pad = { top: 16, right: 16, bottom: 28, left: 32 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;
  const xAt = (i: number) =>
    pad.left + (points.length === 1 ? innerW / 2 : i * stepX);
  const yAt = (v: number) => pad.top + innerH - (v / 100) * innerH;

  const line = points
    .map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.visibilityPct).toFixed(1)}`)
    .join(" ");

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label="Visibility percent over time"
    >
      {/* gridlines + y labels at 0/50/100 */}
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={yAt(v)}
            y2={yAt(v)}
            className="stroke-border"
            strokeWidth={1}
          />
          <text
            x={pad.left - 6}
            y={yAt(v) + 3}
            textAnchor="end"
            className="fill-muted-foreground text-[10px]"
          >
            {v}
          </text>
        </g>
      ))}

      {points.length > 1 ? (
        <polyline
          points={line}
          fill="none"
          className="stroke-primary"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ) : null}

      {points.map((p, i) => (
        <g key={p.finishedAt + i}>
          <circle
            cx={xAt(i)}
            cy={yAt(p.visibilityPct)}
            r={3}
            className="fill-primary"
          />
          {i === 0 || i === points.length - 1 ? (
            <text
              x={xAt(i)}
              y={height - 8}
              textAnchor={i === 0 ? "start" : "end"}
              className="fill-muted-foreground text-[10px]"
            >
              {fmtDate(p.finishedAt)}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
