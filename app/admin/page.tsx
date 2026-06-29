import { createClient } from "@/lib/supabase/server";
import { updateUserAccess, resetUserUsage } from "@/lib/admin/actions";

const ROLES = ["user", "admin"] as const;
const PLANS = ["free", "pro", "agency"] as const;

export default async function AdminPage() {
  // The layout's requireAdmin() gates access; RLS admin-bypass policies let
  // this RLS-scoped client read every user's profiles + projects.
  const supabase = await createClient();

  const [{ data: profiles }, { data: planLimits }, { data: projects }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, role, plan, runs_used_this_period, created_at")
        .order("created_at", { ascending: true }),
      supabase.from("plan_limits").select("plan, monthly_run_quota"),
      supabase
        .from("projects")
        .select("id, name, brand_name, owner_id, created_at")
        .order("created_at", { ascending: false }),
    ]);

  const quotaByPlan = new Map(
    (planLimits ?? []).map((l) => [l.plan, l.monthly_run_quota]),
  );
  const emailById = new Map((profiles ?? []).map((p) => [p.id, p.email]));
  const projectCount = new Map<string, number>();
  for (const proj of projects ?? []) {
    projectCount.set(proj.owner_id, (projectCount.get(proj.owner_id) ?? 0) + 1);
  }

  const users = profiles ?? [];
  const allProjects = projects ?? [];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {users.length} users · {allProjects.length} projects
        </p>
      </div>

      {/* Users */}
      <section>
        <h2 className="mb-3 text-sm font-medium">Users</h2>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Projects</th>
                <th className="px-4 py-3 font-medium">Usage</th>
                <th className="px-4 py-3 font-medium">Role &amp; plan</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => {
                const quota = quotaByPlan.get(u.plan) ?? 0;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{u.email}</div>
                      <div className="text-xs text-muted-foreground">
                        joined {new Date(u.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {projectCount.get(u.id) ?? 0}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {u.runs_used_this_period} / {quota} runs
                    </td>
                    <td className="px-4 py-3">
                      <form
                        action={updateUserAccess}
                        className="flex items-center gap-2"
                        id={`access-${u.id}`}
                      >
                        <input type="hidden" name="user_id" value={u.id} />
                        <select
                          name="role"
                          defaultValue={u.role}
                          className="rounded-lg border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <select
                          name="plan"
                          defaultValue={u.plan}
                          className="rounded-lg border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
                        >
                          {PLANS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="submit"
                          form={`access-${u.id}`}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                        >
                          Save
                        </button>
                        <form action={resetUserUsage}>
                          <input type="hidden" name="user_id" value={u.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-muted"
                          >
                            Reset usage
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Projects */}
      <section>
        <h2 className="mb-3 text-sm font-medium">Projects</h2>
        {allProjects.length === 0 ? (
          <p className="text-sm text-muted-foreground">No projects yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {allProjects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {p.brand_name}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {emailById.get(p.owner_id) ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
