"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";

export type AccountState = { error?: string; message?: string };

export async function updatePassword(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const { supabase } = await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { message: "Password updated." };
}

export async function updateEmail(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const { supabase } = await requireUser();
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const origin = (await headers()).get("origin") ?? "";
  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${origin}/auth/callback?next=/settings` },
  );
  if (error) return { error: error.message };
  return {
    message:
      "Confirmation links sent. Check both your current and new inboxes to finish the change.",
  };
}

export async function deleteAccount(): Promise<void> {
  const { supabase } = await requireUser();

  // Pass the session JWT explicitly so the Edge Function can identify the user.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const { error } = await supabase.functions.invoke("delete-account", {
    headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
    body: {},
  });

  if (error) redirect("/settings?error=delete_failed");

  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
