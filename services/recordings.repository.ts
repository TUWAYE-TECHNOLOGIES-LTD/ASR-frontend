import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { getSupabase } from "../lib/supabase";
import { IS_SUPABASE_CONFIGURED } from "../constants/config";
import { useAuthStore } from "../store/auth.store";
import type {
  SaveRecordingInput,
  SpeechRecording,
} from "../types/recordings.types";
import {
  archiveRecordingFile,
  deleteArchivedRecording,
} from "../utils/recording-archive";

const RECORDINGS_INDEX_KEY = "speech_recordings_index_v1";
const STORAGE_BUCKET = "speech-recordings";

function generateRecordingId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function readIndex(): Promise<SpeechRecording[]> {
  const raw = await AsyncStorage.getItem(RECORDINGS_INDEX_KEY);
  return raw ? (JSON.parse(raw) as SpeechRecording[]) : [];
}

async function writeIndex(recordings: SpeechRecording[]): Promise<void> {
  const trimmed = recordings.slice(0, 200);
  await AsyncStorage.setItem(RECORDINGS_INDEX_KEY, JSON.stringify(trimmed));
}

function buildRemotePath(userId: string, recordingId: string, ext: string): string {
  return `${userId}/${recordingId}.${ext}`;
}

async function uploadToSupabase(recording: SpeechRecording): Promise<SpeechRecording> {
  const supabase = getSupabase();
  const userId = useAuthStore.getState().user?.id;

  if (!supabase || !userId || userId === "dev-local-user") {
    return recording;
  }

  const ext = recording.localAudioUri.split(".").pop() ?? "m4a";
  const remotePath = buildRemotePath(userId, recording.id, ext);

  const base64 = await FileSystem.readAsStringAsync(recording.localAudioUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const binary = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(remotePath, binary, {
      contentType: recording.mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error: dbError } = await supabase.from("speech_recordings").insert({
    id: recording.id,
    user_id: userId,
    source: recording.source,
    transcription: recording.transcription,
    reference_text: recording.referenceText ?? null,
    language: recording.language,
    duration_seconds: recording.durationSeconds ?? null,
    pronunciation: recording.pronunciation ?? null,
    fluency: recording.fluency ?? null,
    overall_label: recording.overallLabel ?? null,
    rating: recording.rating ?? null,
    weak_sounds: recording.weakSounds ?? [],
    audio_path: remotePath,
    audio_mime_type: recording.mimeType,
    audio_size_bytes: recording.sizeBytes ?? null,
    created_at: new Date(recording.createdAt).toISOString(),
  });

  if (dbError) {
    throw new Error(dbError.message);
  }

  return {
    ...recording,
    userId,
    remoteAudioPath: remotePath,
    syncedAt: Date.now(),
    syncError: undefined,
  };
}

async function syncPendingUploads(): Promise<void> {
  if (!IS_SUPABASE_CONFIGURED) return;

  const index = await readIndex();
  let changed = false;

  for (let i = 0; i < index.length; i++) {
    const item = index[i];
    if (item.syncedAt || item.syncError) continue;

    try {
      index[i] = await uploadToSupabase(item);
      changed = true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      index[i] = { ...item, syncError: message };
      changed = true;
    }
  }

  if (changed) await writeIndex(index);
}

/**
 * Persist audio + transcription locally, then queue cloud upload when signed in.
 */
export async function saveSpeechRecording(
  input: SaveRecordingInput,
): Promise<SpeechRecording> {
  if (!input.audioUri?.trim()) {
    throw new Error("Cannot save recording without audio");
  }
  if (!input.transcription?.trim()) {
    throw new Error("Cannot save recording without transcription");
  }

  const id = generateRecordingId();
  const { localUri, mimeType, sizeBytes } = await archiveRecordingFile(
    input.audioUri,
    id,
  );

  const userId = useAuthStore.getState().user?.id ?? null;

  const recording: SpeechRecording = {
    id,
    userId,
    source: input.source,
    transcription: input.transcription.trim(),
    referenceText: input.referenceText?.trim(),
    language: input.language ?? "en",
    durationSeconds: input.durationSeconds,
    pronunciation: input.pronunciation,
    fluency: input.fluency,
    overallLabel: input.overallLabel,
    rating: input.rating,
    weakSounds: input.weakSounds,
    localAudioUri: localUri,
    mimeType,
    sizeBytes,
    createdAt: Date.now(),
  };

  const index = await readIndex();
  index.unshift(recording);
  await writeIndex(index);

  if (IS_SUPABASE_CONFIGURED && userId && userId !== "dev-local-user") {
    try {
      const synced = await uploadToSupabase(recording);
      const updated = await readIndex();
      const idx = updated.findIndex((r) => r.id === id);
      if (idx >= 0) {
        updated[idx] = synced;
        await writeIndex(updated);
      }
      return synced;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      const pending = { ...recording, syncError: message };
      const updated = await readIndex();
      const idx = updated.findIndex((r) => r.id === id);
      if (idx >= 0) {
        updated[idx] = pending;
        await writeIndex(updated);
      }
      return pending;
    }
  }

  return recording;
}

export async function listSpeechRecordings(
  source?: SpeechRecording["source"],
): Promise<SpeechRecording[]> {
  const index = await readIndex();
  if (!source) return index;
  return index.filter((r) => r.source === source);
}

export async function getSpeechRecording(
  id: string,
): Promise<SpeechRecording | null> {
  const index = await readIndex();
  return index.find((r) => r.id === id) ?? null;
}

export async function deleteSpeechRecording(id: string): Promise<void> {
  const index = await readIndex();
  const target = index.find((r) => r.id === id);
  if (!target) return;

  if (target.localAudioUri) {
    await deleteArchivedRecording(target.localAudioUri);
  }

  const supabase = getSupabase();
  const userId = useAuthStore.getState().user?.id;
  if (supabase && userId && target.remoteAudioPath) {
    await supabase.storage.from(STORAGE_BUCKET).remove([target.remoteAudioPath]);
    await supabase.from("speech_recordings").delete().eq("id", id);
  }

  await writeIndex(index.filter((r) => r.id !== id));
}

export async function retryFailedUploads(): Promise<void> {
  const index = await readIndex();
  const reset = index.map((r) =>
    r.syncedAt ? r : { ...r, syncError: undefined },
  );
  await writeIndex(reset);
  await syncPendingUploads();
}

export const recordingsRepository = {
  save: saveSpeechRecording,
  list: listSpeechRecordings,
  get: getSpeechRecording,
  delete: deleteSpeechRecording,
  retrySync: retryFailedUploads,
  syncPending: syncPendingUploads,
};
