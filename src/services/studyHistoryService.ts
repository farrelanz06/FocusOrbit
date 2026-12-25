import { Directory, File, Paths } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export interface StudyHistoryEntry {
  id: string;
  task: string;
  planetName: string;
  duration: number;
  completedAt: string;
  userName?: string;
  studyLocation?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  fileUri?: string;
  photoUri?: string;
}

const HISTORY_LIMIT = 8;
const historyKey = (userId: string) => `focusorbit.study-history.${userId}`;

export async function persistStudyPhoto(
  sessionId: string,
  sourceUri: string,
): Promise<string> {
  const directory = FileSystem.documentDirectory;
  if (!directory) throw new Error("Study photo storage is unavailable.");
  const photoDirectory = `${directory}study-snapshots/`;
  const folder = await FileSystem.getInfoAsync(photoDirectory);
  if (!folder.exists) {
    await FileSystem.makeDirectoryAsync(photoDirectory, {
      intermediates: true,
    });
  }
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const extension = sourceUri.toLowerCase().includes(".png") ? "png" : "jpg";
  const targetUri = `${photoDirectory}${safeId}.${extension}`;
  const existing = await FileSystem.getInfoAsync(targetUri);
  if (existing.exists)
    await FileSystem.deleteAsync(targetUri, { idempotent: true });
  await FileSystem.copyAsync({ from: sourceUri, to: targetUri });
  return targetUri;
}

export async function persistStudyMaterial(
  sessionId: string,
  sourceUri: string,
  fileName: string,
): Promise<string> {
  const materialDirectory = new Directory(Paths.document, "study-materials");
  if (!materialDirectory.exists)
    materialDirectory.create({ intermediates: true });
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const extension = fileName.toLowerCase().endsWith(".docx") ? "docx" : "pdf";
  const target = new File(materialDirectory, `${safeId}.${extension}`);
  if (target.exists) target.delete();
  await new File(sourceUri).copy(target);
  return target.uri;
}

async function readLocalHistory(userId: string): Promise<StudyHistoryEntry[]> {
  const raw = await SecureStore.getItemAsync(historyKey(userId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStudyHistoryEntry).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

async function writeLocalHistory(
  userId: string,
  items: StudyHistoryEntry[],
): Promise<void> {
  await SecureStore.setItemAsync(
    historyKey(userId),
    JSON.stringify(items.slice(0, HISTORY_LIMIT)),
  );
}

function toCloudRow(userId: string, entry: StudyHistoryEntry) {
  return {
    id: entry.id,
    user_id: userId,
    task: entry.task,
    planet_name: entry.planetName,
    duration: entry.duration,
    completed_at: entry.completedAt,
    study_location: entry.studyLocation ?? null,
    file_name: entry.fileName ?? null,
    file_size: entry.fileSize ?? null,
    file_type: entry.fileType ?? null,
  };
}

function fromCloudRow(
  row: Record<string, unknown>,
  local?: StudyHistoryEntry,
): StudyHistoryEntry | null {
  if (
    typeof row.id !== "string" ||
    typeof row.task !== "string" ||
    typeof row.planet_name !== "string" ||
    typeof row.duration !== "number" ||
    typeof row.completed_at !== "string"
  )
    return null;
  return {
    id: row.id,
    task: row.task,
    planetName: row.planet_name,
    duration: row.duration,
    completedAt: row.completed_at,
    userName: local?.userName,
    studyLocation:
      typeof row.study_location === "string" ? row.study_location : undefined,
    fileName: typeof row.file_name === "string" ? row.file_name : undefined,
    fileSize:
      typeof row.file_size === "number"
        ? row.file_size
        : typeof row.file_size === "string"
          ? Number(row.file_size)
          : undefined,
    fileType: typeof row.file_type === "string" ? row.file_type : undefined,
    fileUri: local?.fileUri,
    photoUri: local?.photoUri,
  };
}

async function syncCloudEntry(
  userId: string,
  entry: StudyHistoryEntry,
): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase
      .from("study_sessions")
      .upsert(toCloudRow(userId, entry), { onConflict: "id" });
    if (error)
      console.warn(
        "Study session remains in local history; cloud sync failed",
        error,
      );
  } catch (error) {
    console.warn(
      "Study session remains in local history; cloud sync failed",
      error,
    );
  }
}

export async function getStudyHistory(
  userId: string,
): Promise<StudyHistoryEntry[]> {
  const local = await readLocalHistory(userId);
  if (!isSupabaseConfigured) return local;
  try {
    const { data, error } = await supabase
      .from("study_sessions")
      .select(
        "id,task,planet_name,duration,completed_at,study_location,file_name,file_size,file_type",
      )
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(HISTORY_LIMIT);
    if (error) throw error;
    const localById = new Map(local.map((entry) => [entry.id, entry]));
    const cloud = (data ?? [])
      .map((row) =>
        fromCloudRow(
          row as Record<string, unknown>,
          localById.get(String(row.id)),
        ),
      )
      .filter((entry): entry is StudyHistoryEntry => entry !== null);
    const cloudIds = new Set(cloud.map((entry) => entry.id));
    const merged = [
      ...cloud,
      ...local.filter((entry) => !cloudIds.has(entry.id)),
    ].slice(0, HISTORY_LIMIT);
    await Promise.all(
      local
        .filter((entry) => !cloudIds.has(entry.id))
        .map((entry) => syncCloudEntry(userId, entry)),
    );
    await writeLocalHistory(userId, merged);
    return merged;
  } catch (error) {
    console.warn(
      "Could not load cloud study history; showing local records",
      error,
    );
    return local;
  }
}

export async function saveStudySession(
  userId: string,
  entry: StudyHistoryEntry,
): Promise<StudyHistoryEntry[]> {
  const history = await readLocalHistory(userId);
  const next = [entry, ...history.filter((item) => item.id !== entry.id)].slice(
    0,
    HISTORY_LIMIT,
  );
  await writeLocalHistory(userId, next);
  await syncCloudEntry(userId, entry);
  return next;
}

export async function updateStudySession(
  userId: string,
  entry: StudyHistoryEntry,
): Promise<StudyHistoryEntry[]> {
  const history = await readLocalHistory(userId);
  const previous = history.find((item) => item.id === entry.id);
  const next = history.map((item) => (item.id === entry.id ? entry : item));
  await writeLocalHistory(userId, next);
  await syncCloudEntry(userId, entry);
  if (previous?.fileUri && previous.fileUri !== entry.fileUri) {
    await deleteOwnedAsset(previous.fileUri);
  }
  return next;
}

export async function deleteStudySession(
  userId: string,
  entryId: string,
): Promise<StudyHistoryEntry[]> {
  const history = await readLocalHistory(userId);
  const removed = history.find((item) => item.id === entryId);
  const next = history.filter((item) => item.id !== entryId);
  await writeLocalHistory(userId, next);
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from("study_sessions")
        .delete()
        .eq("id", entryId)
        .eq("user_id", userId);
      if (error) console.warn("Could not delete cloud study session", error);
    } catch (error) {
      console.warn("Could not delete cloud study session", error);
    }
  }
  if (removed?.fileUri) await deleteOwnedAsset(removed.fileUri);
  if (removed?.photoUri) await deleteOwnedAsset(removed.photoUri);
  return next;
}

async function deleteOwnedAsset(uri: string): Promise<void> {
  const directory = FileSystem.documentDirectory;
  if (!directory) return;
  const ownedDirectories = [
    `${directory}study-materials/`,
    `${directory}study-snapshots/`,
  ];
  if (
    !ownedDirectories.some((ownedDirectory) => uri.startsWith(ownedDirectory))
  )
    return;
  await FileSystem.deleteAsync(uri, { idempotent: true });
}

function isStudyHistoryEntry(value: unknown): value is StudyHistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.task === "string" &&
    typeof item.planetName === "string" &&
    typeof item.duration === "number" &&
    typeof item.completedAt === "string"
  );
}
