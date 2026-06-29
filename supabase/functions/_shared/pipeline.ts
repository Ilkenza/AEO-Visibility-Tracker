import { type SupabaseClient } from "npm:@supabase/supabase-js@2";

/**
 * Shared Run-pipeline core used by both `run-check` (manual) and
 * `scheduled-runner` (weekly pg_cron). Providers + LLM-as-judge + per-cell
 * persistence + visibility snapshot live here so the two functions run
 * identical logic. Provider keys are Edge secrets:
 *   OPENAI_API_KEY, PERPLEXITY_API_KEY, ANTHROPIC_API_KEY
 * Tunable via optional secrets: OPENAI_MODEL (gpt-4o), PERPLEXITY_MODEL (sonar),
 *   ANTHROPIC_ENGINE_MODEL (claude-opus-4-8), JUDGE_MODEL (claude-haiku-4-5),
 *   RUN_CONCURRENCY (4)
 */

export type Engine = "openai" | "perplexity" | "anthropic";
export const ENGINES: Engine[] = ["openai", "perplexity", "anthropic"];

export type Mention = {
  name: string;
  position: number;
  category: "brand" | "competitor" | "discovered";
};

export type NamedEntity = { name: string; aliases: string[] };

export const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

// ----------------------------------------------------------- helpers ------

export async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      }
    }
  }
  throw lastErr;
}

/** Bounded-concurrency map preserving input order. */
export async function pool<T, R>(
  items: T[],
  size: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

// --------------------------------------------------------- providers ------

async function askOpenAI(question: string): Promise<string> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY is not configured");
  const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: question }] }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function askPerplexity(question: string): Promise<string> {
  const key = Deno.env.get("PERPLEXITY_API_KEY");
  if (!key) throw new Error("PERPLEXITY_API_KEY is not configured");
  const model = Deno.env.get("PERPLEXITY_MODEL") ?? "sonar";
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: question }] }),
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function askAnthropic(question: string): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY is not configured");
  const model = Deno.env.get("ANTHROPIC_ENGINE_MODEL") ?? "claude-opus-4-8";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [{ role: "user", content: question }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.content ?? [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("\n");
}

const ASK: Record<Engine, (q: string) => Promise<string>> = {
  openai: askOpenAI,
  perplexity: askPerplexity,
  anthropic: askAnthropic,
};

// ----------------------------------------------------- LLM-as-judge --------

async function judge(
  answer: string,
  brand: NamedEntity,
  competitors: NamedEntity[],
): Promise<Mention[]> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY is not configured");
  const model = Deno.env.get("JUDGE_MODEL") ?? "claude-haiku-4-5";

  const system =
    "You analyze an AI assistant's answer and extract every real brand, company, " +
    "or product name mentioned, in order of first appearance. Classify each:\n" +
    '- "brand": the tracked brand (match its name or any alias, case-insensitive).\n' +
    '- "competitor": one of the listed competitors (match name or alias).\n' +
    '- "discovered": any other real brand/company/product not in those lists.\n' +
    "position is the 1-based order of first appearance. Ignore generic words; " +
    "only include real brand/company/product names.";

  const fmt = (e: NamedEntity) =>
    e.aliases.length ? `${e.name} (aliases: ${e.aliases.join(", ")})` : e.name;

  const userContent =
    `Tracked brand: ${fmt(brand)}\n` +
    `Competitors: ${competitors.length ? competitors.map(fmt).join("; ") : "(none)"}\n\n` +
    `AI assistant answer:\n"""\n${answer}\n"""`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 2048,
      system,
      messages: [{ role: "user", content: userContent }],
      tools: [
        {
          name: "record_mentions",
          description: "Record all brand mentions found in the answer.",
          strict: true,
          input_schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              mentions: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    name: { type: "string" },
                    position: { type: "integer" },
                    category: {
                      type: "string",
                      enum: ["brand", "competitor", "discovered"],
                    },
                  },
                  required: ["name", "position", "category"],
                },
              },
            },
            required: ["mentions"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "record_mentions" },
    }),
  });
  if (!res.ok) throw new Error(`Judge ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const toolUse = (data.content ?? []).find(
    (b: { type: string }) => b.type === "tool_use",
  );
  return (toolUse?.input?.mentions ?? []) as Mention[];
}

// -------------------------------------------------------- quota -----------

export type Quota = {
  plan: string;
  used: number;
  periodStartedAt: string;
  quota: number;
};

/** Loads a user's quota, resetting the period if it's older than 30 days. */
export async function loadAndResetQuota(
  admin: SupabaseClient,
  userId: string,
): Promise<Quota | null> {
  const { data: profile } = await admin
    .from("profiles")
    .select("plan, runs_used_this_period, period_started_at")
    .eq("id", userId)
    .single();
  if (!profile) return null;

  let used = profile.runs_used_this_period as number;
  let periodStartedAt = profile.period_started_at as string;
  if (Date.now() - new Date(periodStartedAt).getTime() > PERIOD_MS) {
    used = 0;
    periodStartedAt = new Date().toISOString();
    await admin
      .from("profiles")
      .update({ runs_used_this_period: 0, period_started_at: periodStartedAt })
      .eq("id", userId);
  }

  const { data: limits } = await admin
    .from("plan_limits")
    .select("monthly_run_quota")
    .eq("plan", profile.plan)
    .single();

  return {
    plan: profile.plan as string,
    used,
    periodStartedAt,
    quota: limits?.monthly_run_quota ?? 0,
  };
}

export async function incrementUsage(
  admin: SupabaseClient,
  userId: string,
  used: number,
  periodStartedAt: string,
): Promise<void> {
  await admin
    .from("profiles")
    .update({ runs_used_this_period: used + 1, period_started_at: periodStartedAt })
    .eq("id", userId);
}

// -------------------------------------------------- run a single project --

export type RunPipelineOptions = {
  projectId: string;
  brand: NamedEntity;
  competitors: NamedEntity[];
  activeQuestions: { id: string; text: string }[];
  trigger: "manual" | "scheduled";
};

/**
 * Executes the full pipeline for one project: creates the run, queries every
 * (question x engine) with bounded concurrency, runs the judge, persists one
 * run_results row per cell (partial failures kept with an `error`), then
 * snapshots visibility_pct. On a fatal error the run is marked `error` and the
 * error rethrown. Caller is responsible for quota check + usage increment.
 */
export async function runProjectPipeline(
  admin: SupabaseClient,
  opts: RunPipelineOptions,
): Promise<{ runId: string; visibilityPct: number }> {
  const { data: run, error: runErr } = await admin
    .from("runs")
    .insert({
      project_id: opts.projectId,
      status: "running",
      trigger: opts.trigger,
      engines: ENGINES,
    })
    .select("id")
    .single();
  if (runErr || !run) throw new Error(runErr?.message ?? "Could not start run.");

  try {
    const concurrency = Number(Deno.env.get("RUN_CONCURRENCY") ?? "4");
    const tasks = opts.activeQuestions.flatMap((q) =>
      ENGINES.map((engine) => ({ question: q, engine })),
    );

    const rows = await pool(tasks, concurrency, async ({ question, engine }) => {
      let rawAnswer: string | null = null;
      let mentions: Mention[] = [];
      let error: string | null = null;
      try {
        rawAnswer = await withRetry(() => ASK[engine](question.text));
        mentions = await withRetry(() =>
          judge(rawAnswer!, opts.brand, opts.competitors),
        );
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      const brandHits = mentions.filter((m) => m.category === "brand");
      return {
        run_id: run.id,
        question_id: question.id,
        engine,
        raw_answer: rawAnswer,
        brand_mentioned: brandHits.length > 0,
        brand_position: brandHits.length
          ? Math.min(...brandHits.map((m) => m.position))
          : null,
        mentions,
        error,
      };
    });

    await admin.from("run_results").insert(rows);

    const mentionedQuestionIds = new Set(
      rows.filter((r) => r.brand_mentioned).map((r) => r.question_id),
    );
    const visibilityPct = Math.round(
      (mentionedQuestionIds.size / opts.activeQuestions.length) * 100,
    );

    await admin
      .from("runs")
      .update({
        status: "done",
        finished_at: new Date().toISOString(),
        visibility_pct: visibilityPct,
      })
      .eq("id", run.id);

    return { runId: run.id, visibilityPct };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await admin
      .from("runs")
      .update({
        status: "error",
        error: message,
        finished_at: new Date().toISOString(),
      })
      .eq("id", run.id);
    throw e;
  }
}
