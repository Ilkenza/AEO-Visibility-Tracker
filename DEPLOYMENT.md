# Deployment — AEO Visibility Tracker

Production build is clean (`npm run build`). Host: **Vercel** (Next.js app) + **Supabase cloud** (already provisioned, ref `bmaamlyojmumfyyzawzj`).

## 1. Vercel project

- Connect the GitHub repo; framework preset **Next.js** (build/output auto-detected).
- Environment variables (Production + Preview) — the app needs **only these two**, both public/browser-safe:
  - `NEXT_PUBLIC_SUPABASE_URL` = `https://bmaamlyojmumfyyzawzj.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the anon/publishable key
- The app does **not** use the service-role key (admin uses RLS `is_admin()` bypass). The `proxy.ts` session refresh runs on Node and works on Vercel out of the box.

## 2. Supabase Auth (redirect allow-list)

In Supabase → Authentication → URL Configuration:
- **Site URL** = the Vercel production URL.
- **Redirect URLs**: add `https://<your-domain>/auth/callback` (and the Vercel preview pattern if you use previews). Email-confirmation links return to `/auth/callback`.

## 3. Provider keys (Edge Function secrets)

Set on the Supabase project (Dashboard → Edge Functions → Secrets, or `supabase secrets set`). Used by both `run-check` and `scheduled-runner`:
- `OPENAI_API_KEY`, `PERPLEXITY_API_KEY`, `ANTHROPIC_API_KEY`
- Optional overrides: `OPENAI_MODEL`, `PERPLEXITY_MODEL`, `ANTHROPIC_ENGINE_MODEL`, `JUDGE_MODEL`, `RUN_CONCURRENCY`.

## 4. Weekly cron auth (Vault)

So the `aeo-weekly-runner` pg_cron job can authenticate to `scheduled-runner`:
```sql
select vault.create_secret('<service-role-key>', 'service_role_key');
```
Until this exists the cron fires but gets 401 (empty bearer). Manual runs are unaffected.

## 5. Smoke test (acceptance, SOW §8)

1. **Signup → email verify → dashboard** (new account, unaided).
2. Create a project, add brand + 3–5 questions + a competitor.
3. **Run check** → grid fills across all 3 engines; click a square → drawer shows per-engine answers + ordered mentions; visibility % matches a manual count.
4. Force one provider error (e.g. a bad model override) → that cell saves an `error`, the run still completes.
5. **Quota** → set a tiny quota in admin → Run blocked at cap with a clear message.
6. **Admin** → change a user's plan/role; confirm a non-admin is redirected from `/admin`.
7. **Weekly** → enable auto-run on a project, then `select cron.schedule(...)` is present (`select * from cron.job`); invoke `scheduled-runner` (or wait for the schedule) → only opted-in, in-quota projects run.

## Notes

- The `next build` "multiple lockfiles / inferred workspace root" warning comes from running inside the git worktree; on the deployed single-root checkout it won't appear. Do **not** set `turbopack.root = import.meta.dirname` (it breaks Turbopack dev).
- Before launch, clear the synthetic demo rows seeded for verification (the `Acme — Serbia` runs/results) so real runs start clean.
