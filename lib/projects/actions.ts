"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/guards";
import { assertCanAddQuestion, assertCanCreateProject } from "@/lib/quota";

export type ActionState = { error?: string; ok?: boolean };

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function parseAliases(formData: FormData, key: string): string[] {
  return String(formData.get(key) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------- projects ---

export async function createProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, profile } = await requireProfile();
  const name = str(formData, "name");
  const brand_name = str(formData, "brand_name");
  if (!name || !brand_name)
    return { error: "Project name and brand name are required." };

  const check = await assertCanCreateProject(supabase, profile.plan);
  if (!check.ok) return { error: check.message };

  const { data, error } = await supabase
    .from("projects")
    .insert({
      name,
      brand_name,
      brand_aliases: parseAliases(formData, "brand_aliases"),
      niche: str(formData, "niche") || null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  redirect(`/project/${data.id}`);
}

export async function updateProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireProfile();
  const id = str(formData, "project_id");
  const name = str(formData, "name");
  const brand_name = str(formData, "brand_name");
  if (!id) return { error: "Missing project." };
  if (!name || !brand_name)
    return { error: "Project name and brand name are required." };

  const { error } = await supabase
    .from("projects")
    .update({
      name,
      brand_name,
      brand_aliases: parseAliases(formData, "brand_aliases"),
      niche: str(formData, "niche") || null,
    })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath(`/project/${id}`);
  return { ok: true };
}

export async function deleteProject(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const id = str(formData, "project_id");
  if (id) await supabase.from("projects").delete().eq("id", id);
  redirect("/dashboard");
}

export async function setAutoWeekly(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const id = str(formData, "project_id");
  const next = str(formData, "next") === "true";
  if (id) {
    await supabase.from("projects").update({ auto_weekly: next }).eq("id", id);
    revalidatePath(`/project/${id}`);
  }
}

// ------------------------------------------------------------- competitors ---

export async function addCompetitor(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireProfile();
  const project_id = str(formData, "project_id");
  const name = str(formData, "name");
  if (!project_id) return { error: "Missing project." };
  if (!name) return { error: "Competitor name is required." };

  const { error } = await supabase.from("competitors").insert({
    project_id,
    name,
    aliases: parseAliases(formData, "aliases"),
  });
  if (error) return { error: error.message };

  revalidatePath(`/project/${project_id}`);
  return {};
}

/** One-click "Add to tracking" for a brand the judge flagged as discovered. */
export async function addDiscoveredCompetitor(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const project_id = str(formData, "project_id");
  const name = str(formData, "name");
  if (!project_id || !name) return;

  // RLS (competitors_all) scopes the insert to the project's owner.
  await supabase.from("competitors").insert({ project_id, name, aliases: [] });
  revalidatePath(`/project/${project_id}`);
}

export async function deleteCompetitor(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const id = str(formData, "competitor_id");
  const project_id = str(formData, "project_id");
  if (id) await supabase.from("competitors").delete().eq("id", id);
  if (project_id) revalidatePath(`/project/${project_id}`);
}

// ---------------------------------------------------------------- questions ---

export async function addQuestion(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, profile } = await requireProfile();
  const project_id = str(formData, "project_id");
  const text = str(formData, "text");
  if (!project_id) return { error: "Missing project." };
  if (!text) return { error: "Question text is required." };

  const check = await assertCanAddQuestion(supabase, profile.plan, project_id);
  if (!check.ok) return { error: check.message };

  const { error } = await supabase
    .from("questions")
    .insert({ project_id, text });
  if (error) return { error: error.message };

  revalidatePath(`/project/${project_id}`);
  return {};
}

export async function deleteQuestion(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const id = str(formData, "question_id");
  const project_id = str(formData, "project_id");
  if (id) await supabase.from("questions").delete().eq("id", id);
  if (project_id) revalidatePath(`/project/${project_id}`);
}

export async function toggleQuestion(formData: FormData): Promise<void> {
  const { supabase } = await requireProfile();
  const id = str(formData, "question_id");
  const project_id = str(formData, "project_id");
  const next = str(formData, "next") === "true";
  if (id) {
    await supabase.from("questions").update({ is_active: next }).eq("id", id);
  }
  if (project_id) revalidatePath(`/project/${project_id}`);
}
