import Link from "next/link";
import { getUser } from "@/lib/auth/guards";
import { mockDemo } from "@/lib/mock-demo";
import { VisibilityGrid } from "@/components/dashboard/visibility-grid";
import { HeadToHead } from "@/components/dashboard/head-to-head";
import { TrendChart } from "@/components/dashboard/trend-chart";

const TIERS = [
  {
    name: "Free",
    price: "€0",
    period: "/mo",
    desc: "Try it on a single brand.",
    features: ["1 project", "5 questions", "4 runs / month", "All 3 AI engines"],
    cta: "Get started",
    highlight: false,
  },
  {
    name: "Pro",
    price: "Custom",
    period: "",
    desc: "For growing brands.",
    features: [
      "3 projects",
      "30 questions / project",
      "~12 runs / month",
      "Weekly auto-run",
    ],
    cta: "Get started",
    highlight: true,
  },
  {
    name: "Agency",
    price: "Custom",
    period: "",
    desc: "For agencies with many clients.",
    features: [
      "15 projects",
      "50 questions / project",
      "Weekly automated runs",
      "Discovered competitors",
    ],
    cta: "Contact us",
    highlight: false,
  },
];

export default async function LandingPage() {
  const user = await getUser();

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">
          AEO <span className="text-primary">Visibility</span>
        </span>
        <nav className="flex items-center gap-3 text-sm">
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground transition hover:opacity-90"
            >
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-muted-foreground transition hover:text-foreground"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground transition hover:opacity-90"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-3xl px-6 pb-12 pt-16 text-center sm:pt-24">
        <p className="mb-4 inline-block rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
          ChatGPT · Perplexity · Claude
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Know when AI recommends your brand
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          People ask AI assistants instead of Googling. Track whether ChatGPT,
          Perplexity, and Claude mention you — or only your competitors — for the
          questions that matter, and watch it trend over time.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href={user ? "/dashboard" : "/register"}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Start tracking free
          </Link>
          <Link
            href="#demo"
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            See how it works
          </Link>
        </div>
      </section>

      {/* Demo dashboard */}
      <section id="demo" className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Your AI visibility, at a glance
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            A live demo with sample data — click any square to see each engine&apos;s
            answer.
          </p>
        </div>

        <div className="space-y-6 rounded-2xl border border-border bg-card/40 p-6">
          <div className="grid gap-6 md:grid-cols-[200px_1fr]">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Visibility
              </p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">
                {mockDemo.visibilityPct}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                mentioned in {mockDemo.cells.filter((c) => c.mentioned).length} of{" "}
                {mockDemo.cells.length} questions
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Questions</h3>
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
                1 square = 1 question
              </p>
              <VisibilityGrid cells={mockDemo.cells} />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="mb-4 text-sm font-medium">Head-to-head</h3>
              <HeadToHead
                rows={mockDemo.headToHead}
                totalQuestions={mockDemo.cells.length}
              />
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="mb-4 text-sm font-medium">Visibility trend</h3>
              <TrendChart points={mockDemo.trend} />
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Simple, transparent pricing
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Start free. Upgrade when you&apos;re tracking more brands.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`rounded-2xl border p-6 ${
                tier.highlight
                  ? "border-primary bg-card"
                  : "border-border bg-card/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{tier.name}</h3>
                {tier.highlight ? (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                    Popular
                  </span>
                ) : null}
              </div>
              <p className="mt-3">
                <span className="text-3xl font-semibold tracking-tight">
                  {tier.price}
                </span>
                <span className="text-sm text-muted-foreground">{tier.period}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{tier.desc}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="text-success">✓</span>
                    <span className="text-muted-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={user ? "/dashboard" : "/register"}
                className={`mt-6 block rounded-lg px-4 py-2 text-center text-sm font-medium transition ${
                  tier.highlight
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "border border-border hover:bg-muted"
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl border-t border-border px-6 py-8 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            AEO <span className="text-primary">Visibility</span> — AI brand
            tracking
          </span>
          <div className="flex gap-4">
            <Link href="#demo" className="transition hover:text-foreground">
              Demo
            </Link>
            <Link href="#pricing" className="transition hover:text-foreground">
              Pricing
            </Link>
            <Link href="/login" className="transition hover:text-foreground">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
