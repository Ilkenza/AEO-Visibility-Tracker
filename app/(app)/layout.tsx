import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { requireProfile } from "@/lib/auth/guards";

const PLAN_LABEL: Record<string, string> = {
  free: "Free",
  pro: "Pro",
  agency: "Agency",
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireProfile();
  const isAdmin = profile.role === "admin";

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card px-4 py-6 md:flex">
        <Link href="/dashboard" className="px-2 text-lg font-semibold tracking-tight">
          AEO<span className="text-primary"> Visibility</span>
        </Link>
        <nav className="mt-8 flex flex-col gap-1 text-sm">
          <Link
            href="/dashboard"
            className="rounded-lg px-2 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Dashboard
          </Link>
          <Link
            href="/settings"
            className="rounded-lg px-2 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Settings
          </Link>
          {isAdmin ? (
            <Link
              href="/admin"
              className="rounded-lg px-2 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              Admin
            </Link>
          ) : null}
        </nav>
        <div className="mt-auto border-t border-border pt-4">
          <p className="truncate px-2 text-sm font-medium">{user.email}</p>
          <p className="px-2 text-xs text-muted-foreground">
            {PLAN_LABEL[profile.plan] ?? profile.plan} plan
            {isAdmin ? " · admin" : ""}
          </p>
          <form action={signOut} className="mt-3 px-2">
            <button
              type="submit"
              className="text-sm text-muted-foreground transition hover:text-danger"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 px-6 py-8 md:px-10">{children}</main>
    </div>
  );
}
