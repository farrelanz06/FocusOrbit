import { isSupabaseConfigured, supabase } from "../lib/supabase";

export interface CreatorMission {
  id: string;
  title: string;
  description: string;
  planetName: string;
  isPublished: boolean;
  createdAt: string;
}

type MissionRow = {
  id: string;
  title: string;
  description: string;
  planet_name: string;
  is_published: boolean;
  created_at: string;
};

export type CreatorMissionDraft = Pick<
  CreatorMission,
  "title" | "description" | "planetName" | "isPublished"
>;

function mapMission(row: MissionRow): CreatorMission {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    planetName: row.planet_name,
    isPublished: row.is_published,
    createdAt: row.created_at,
  };
}

function requireSupabase() {
  if (!isSupabaseConfigured)
    throw new Error("Configure Supabase before managing creator missions.");
}

export async function getCreatorMissions(): Promise<CreatorMission[]> {
  requireSupabase();
  const { data, error } = await supabase
    .from("creator_missions")
    .select("id,title,description,planet_name,is_published,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => mapMission(row as MissionRow));
}

export async function getPublishedCreatorMissions(): Promise<CreatorMission[]> {
  requireSupabase();
  const { data, error } = await supabase
    .from("creator_missions")
    .select("id,title,description,planet_name,is_published,created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => mapMission(row as MissionRow));
}

export async function createCreatorMission(
  userId: string,
  draft: CreatorMissionDraft,
): Promise<void> {
  requireSupabase();
  const { error } = await supabase.from("creator_missions").insert({
    title: draft.title.trim(),
    description: draft.description.trim(),
    planet_name: draft.planetName,
    is_published: draft.isPublished,
    created_by: userId,
  });
  if (error) throw error;
}

export async function updateCreatorMission(
  id: string,
  draft: CreatorMissionDraft,
): Promise<void> {
  requireSupabase();
  const { error } = await supabase
    .from("creator_missions")
    .update({
      title: draft.title.trim(),
      description: draft.description.trim(),
      planet_name: draft.planetName,
      is_published: draft.isPublished,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteCreatorMission(id: string): Promise<void> {
  requireSupabase();
  const { error } = await supabase
    .from("creator_missions")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
