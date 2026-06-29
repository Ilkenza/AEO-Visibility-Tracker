import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Client = SupabaseClient<Database>;

/** Returns the current user or null (no redirect). */
export async function getUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** Requires an authenticated user; redirects to /login otherwise. */
export async function requireUser(): Promise<{
  supabase: Client;
  user: User;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

/** Requires an authenticated user and loads their profile row. */
export async function requireProfile(): Promise<{
  supabase: Client;
  user: User;
  profile: Profile;
}> {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");
  return { supabase, user, profile };
}

/** Requires an admin user; redirects non-admins to /dashboard. */
export async function requireAdmin(): Promise<{
  supabase: Client;
  user: User;
  profile: Profile;
}> {
  const ctx = await requireProfile();
  if (ctx.profile.role !== "admin") redirect("/dashboard");
  return ctx;
}
