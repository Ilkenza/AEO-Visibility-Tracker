import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

/**
 * delete-account — lets a signed-in user permanently delete their own account.
 *
 * Invoked from a Next.js Server Action with the user's JWT (verify_jwt=true).
 * Identifies the caller via an RLS-scoped client, then uses the service-role
 * client (Edge runtime secret) to delete the auth user. FK ON DELETE CASCADE
 * from auth.users removes the profile, projects, and all dependent rows.
 * Keeping deletion here keeps the service-role key out of the Next.js app.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok");

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ ok: false, error: "Missing authorization." }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user) return json({ ok: false, error: "Not authenticated." }, 401);

  const admin = createClient(url, serviceKey);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return json({ ok: false, error: error.message }, 500);

  return json({ ok: true });
});
