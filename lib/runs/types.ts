import type { Database } from "@/lib/database.types";

export type Engine = Database["public"]["Enums"]["ai_engine"];

export const ENGINES: Engine[] = ["openai", "perplexity", "anthropic"];

export const ENGINE_LABELS: Record<Engine, string> = {
  openai: "ChatGPT",
  perplexity: "Perplexity",
  anthropic: "Claude",
};

export type MentionCategory = "brand" | "competitor" | "discovered";

export type Mention = {
  name: string;
  position: number;
  category: MentionCategory;
};

/** One engine's result for a single question, shaped for the UI. */
export type EngineResult = {
  engine: Engine;
  rawAnswer: string | null;
  error: string | null;
  brandMentioned: boolean;
  brandPosition: number | null;
  mentions: Mention[];
};

/** One square in the grid: a question aggregated across engines. */
export type QuestionCell = {
  questionId: string;
  text: string;
  mentioned: boolean; // true if the brand is mentioned by >= 1 engine
  results: EngineResult[];
};

export type HeadToHeadRow = {
  name: string;
  isBrand: boolean;
  count: number; // # of questions mentioned in the latest run
};

export type DiscoveredRow = { name: string; count: number };

export type LatestRun = {
  id: string;
  visibilityPct: number | null;
  finishedAt: string | null;
  cells: QuestionCell[];
  headToHead: HeadToHeadRow[];
  discovered: DiscoveredRow[];
};

export type TrendPoint = { finishedAt: string; visibilityPct: number };
