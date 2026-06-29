import {
  ENGINES,
  type HeadToHeadRow,
  type Mention,
  type QuestionCell,
  type TrendPoint,
} from "@/lib/runs/types";

/**
 * Hardcoded mock data for the public "how it works" demo dashboard on the
 * landing page. Feeds the same components as the real product (VisibilityGrid,
 * HeadToHead, TrendChart) so the demo and the app share one visual.
 */

const BRAND = "Your Brand";

function cell(
  text: string,
  mentioned: boolean,
  position: number,
  competitor: string,
): QuestionCell {
  const mentions = (): Mention[] => {
    const out: Mention[] = [];
    let p = 0;
    if (mentioned) out.push({ name: BRAND, position: ++p, category: "brand" });
    out.push({ name: competitor, position: ++p, category: "competitor" });
    out.push({ name: "Northwind Studio", position: ++p, category: "discovered" });
    return out;
  };
  const answer = mentioned
    ? `Strong options here include ${BRAND}, ${competitor}, and Northwind Studio. ${BRAND} is a particularly good fit.`
    : `I'd recommend ${competitor} and Northwind Studio for this.`;

  return {
    questionId: text,
    text,
    mentioned,
    results: ENGINES.map((engine) => ({
      engine,
      rawAnswer: answer,
      error: null,
      brandMentioned: mentioned,
      brandPosition: mentioned ? position : null,
      mentions: mentions(),
    })),
  };
}

export const mockDemo: {
  visibilityPct: number;
  cells: QuestionCell[];
  headToHead: HeadToHeadRow[];
  trend: TrendPoint[];
} = {
  visibilityPct: 63,
  cells: [
    cell("Best Webflow agency for SaaS?", true, 1, "Pixel Forge"),
    cell("Top no-code studios in Europe?", true, 2, "Pixel Forge"),
    cell("Who builds high-converting landing pages?", false, 0, "BrightLabs"),
    cell("Recommended Framer experts?", true, 1, "Pixel Forge"),
    cell("Best agency for marketing sites?", true, 3, "BrightLabs"),
    cell("Affordable web design studios?", false, 0, "BrightLabs"),
    cell("Who is great at design systems?", true, 2, "Pixel Forge"),
    cell("Best partners for a rebrand?", false, 0, "BrightLabs"),
  ],
  headToHead: [
    { name: "Pixel Forge", isBrand: false, count: 6 },
    { name: BRAND, isBrand: true, count: 5 },
    { name: "BrightLabs", isBrand: false, count: 4 },
    { name: "Northwind Studio", isBrand: false, count: 3 },
  ],
  trend: [
    { finishedAt: "2026-05-04T12:00:00Z", visibilityPct: 38 },
    { finishedAt: "2026-05-18T12:00:00Z", visibilityPct: 50 },
    { finishedAt: "2026-06-01T12:00:00Z", visibilityPct: 50 },
    { finishedAt: "2026-06-15T12:00:00Z", visibilityPct: 63 },
  ],
};
