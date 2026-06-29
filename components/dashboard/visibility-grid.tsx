"use client";

import { useEffect, useState } from "react";
import {
  ENGINE_LABELS,
  type MentionCategory,
  type QuestionCell,
} from "@/lib/runs/types";

const CATEGORY_STYLES: Record<MentionCategory, string> = {
  brand: "bg-primary/15 text-primary",
  competitor: "bg-muted text-muted-foreground",
  discovered: "bg-success/15 text-success",
};

export function VisibilityGrid({ cells }: { cells: QuestionCell[] }) {
  const [selected, setSelected] = useState<QuestionCell | null>(null);

  if (cells.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No results in the latest run.
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {cells.map((cell) => (
          <button
            key={cell.questionId}
            onClick={() => setSelected(cell)}
            title={cell.text}
            aria-label={`${cell.text} — ${cell.mentioned ? "mentioned" : "not mentioned"}`}
            className={`h-9 w-9 rounded-md border transition hover:ring-2 hover:ring-primary/40 ${
              cell.mentioned
                ? "border-success/40 bg-success/70"
                : "border-border bg-muted"
            }`}
          />
        ))}
      </div>

      {selected ? (
        <Drawer cell={selected} onClose={() => setSelected(null)} />
      ) : null}
    </>
  );
}

function Drawer({
  cell,
  onClose,
}: {
  cell: QuestionCell;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden
      />
      <aside className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Question
            </p>
            <h2 className="mt-1 text-lg font-medium">{cell.text}</h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-sm text-muted-foreground transition hover:bg-muted"
          >
            Close
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {cell.results.map((r) => (
            <section key={r.engine} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{ENGINE_LABELS[r.engine]}</h3>
                {r.error ? (
                  <span className="rounded bg-danger/15 px-2 py-0.5 text-xs text-danger">
                    Error
                  </span>
                ) : r.brandMentioned ? (
                  <span className="rounded bg-success/15 px-2 py-0.5 text-xs text-success">
                    Mentioned{r.brandPosition ? ` · #${r.brandPosition}` : ""}
                  </span>
                ) : (
                  <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    Not mentioned
                  </span>
                )}
              </div>

              {r.error ? (
                <p className="mt-3 text-sm text-danger">{r.error}</p>
              ) : (
                <>
                  {r.mentions.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {[...r.mentions]
                        .sort((a, b) => a.position - b.position)
                        .map((m, i) => (
                          <span
                            key={`${m.name}-${i}`}
                            className={`rounded px-2 py-0.5 text-xs ${CATEGORY_STYLES[m.category]}`}
                          >
                            {m.position}. {m.name}
                          </span>
                        ))}
                    </div>
                  ) : null}
                  <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                    {r.rawAnswer || "(empty answer)"}
                  </p>
                </>
              )}
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
