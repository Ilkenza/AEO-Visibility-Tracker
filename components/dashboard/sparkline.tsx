/** Tiny inline visibility-% sparkline (0–100) for dashboard cards. */
export function Sparkline({
  values,
  width = 120,
  height = 32,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  if (values.length === 0) return null;

  const max = 100;
  const stepX = values.length > 1 ? width / (values.length - 1) : 0;
  const points = values
    .map((v, i) => {
      const x = values.length === 1 ? width / 2 : i * stepX;
      const y = height - (Math.max(0, Math.min(max, v)) / max) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden
    >
      {values.length === 1 ? (
        <circle
          cx={width / 2}
          cy={height - (values[0] / max) * height}
          r={2.5}
          className="fill-primary"
        />
      ) : (
        <polyline
          points={points}
          fill="none"
          className="stroke-primary"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
