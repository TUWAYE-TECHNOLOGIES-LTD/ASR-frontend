import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { getSupabase } from '../lib/supabase';
import { accountKey, captureAccount, serializeAccount } from './account-storage';
import type { SaveRecordingInput, SpeechRecording } from '../types/recordings.types';
import { archiveRecordingFile, deleteArchivedRecording, getArchivedRecordingBytes } from '../utils/recording-archive';
import { deletePracticeAttempt, savePracticeAttempt } from './practice-attempts.repository';

const LEGACY_INDEX = 'speech_recordings_index_v1';
const STORAGE_BUCKET = 'speech-recordings';
const MAX_ARCHIVED_BYTES = 250 * 1024 * 1024;
const syncing = new Map<string, { generation: number; promise: Promise<void> }>();
type Account = ReturnType<typeof captureAccount>;

async function readIndex(account: Account): Promise<SpeechRecording[]> {
  account.assertCurrent();
  const key = accountKey(LEGACY_INDEX, account.owner);
  let raw = await AsyncStorage.getItem(key);
  account.assertCurrent();
  if (raw === null) {
    // Migrate only records with explicit ownership. Unowned legacy data remains
    // preserved in its original key; never assign it to whoever next logs in.
    const legacy = await AsyncStorage.getItem(LEGACY_INDEX);
    account.assertCurrent();
    const rows: SpeechRecording[] = legacy ? JSON.parse(legacy) : [];
    raw = JSON.stringify(rows.filter(r => r.userId === account.owner));
    await AsyncStorage.setItem(key, raw);
    account.assertCurrent();
  }
  return (JSON.parse(raw) as SpeechRecording[]).filter(r => r.userId === account.owner);
}

async function writeIndex(account: Account, rows: SpeechRecording[]) {
  account.assertCurrent();
  if (rows.some(row => row.userId !== account.owner)) throw new Error('Recording owner mismatch');
  // Never silently evict pending audio. A bounded retention policy follows in the outbox package.
  await AsyncStorage.setItem(accountKey(LEGACY_INDEX, account.owner), JSON.stringify(rows));
  account.assertCurrent();
}

async function assertRemoteOwner(account: Account) {
  account.assertCurrent();
  const client = getSupabase();
  if (!client) throw new Error('Speech storage is not configured');
  const { data, error } = await client.auth.getSession();
  account.assertCurrent();
  if (error || data.session?.user.id !== account.owner) throw new Error('Recording session changed');
  return client;
}

async function upload(account: Account, recording: SpeechRecording): Promise<SpeechRecording> {
  if (recording.userId !== account.owner) throw new Error('Recording owner mismatch');
  const base64 = await FileSystem.readAsStringAsync(recording.localAudioUri, { encoding: FileSystem.EncodingType.Base64 });
  account.assertCurrent();
  const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const ext = recording.localAudioUri.split('.').pop() ?? 'm4a';
  const path = `${account.owner}/${recording.id}.${ext}`;
  const client = await assertRemoteOwner(account);
  const { error: audioError } = await client.storage.from(STORAGE_BUCKET).upload(path, binary, {
    contentType: recording.mimeType, upsert: true,
  });
  account.assertCurrent();
  if (audioError) throw new Error('Audio upload failed; recording retained for retry');
  await assertRemoteOwner(account);
  const { error } = await client.from('speech_recordings').upsert({
    id: recording.id, user_id: account.owner, source: recording.source,
    transcription: recording.transcription, reference_text: recording.referenceText ?? null,
    language: recording.language, duration_seconds: recording.durationSeconds ?? null,
    pronunciation: recording.pronunciation ?? null, fluency: recording.fluency ?? null,
    overall_label: recording.overallLabel ?? null, rating: recording.rating ?? null,
    score_version: recording.scoreVersion ?? null, measurement: recording.measurement ?? null,
    transcript_accuracy: recording.transcriptAccuracy ?? null, fluency_measured: recording.fluencyMeasured ?? false,
    weak_sounds: recording.weakSounds ?? [], audio_path: path,
    audio_mime_type: recording.mimeType, audio_size_bytes: recording.sizeBytes ?? null,
    created_at: new Date(recording.createdAt).toISOString(),
  }, { onConflict: 'id' });
  account.assertCurrent();
  if (error) throw new Error('Recording sync failed; recording retained for retry');
  return { ...recording, remoteAudioPath: path, syncedAt: Date.now(), syncError: undefined };
}

export async function saveSpeechRecording(input: SaveRecordingInput): Promise<SpeechRecording> {
  const account = captureAccount();
  if (input.ownerId !== account.owner) throw new Error('Recording owner changed');
  if (!input.audioUri?.trim() || !input.transcription?.trim()) throw new Error('Audio and transcription are required');
  const recording = await serializeAccount(account.owner, async () => {
    account.assertCurrent();
    const retained = await readIndex(account);
    const existing = input.id ? retained.find(row => row.id === input.id) : null;
    if (existing) return existing;
    const sourceInfo = await FileSystem.getInfoAsync(input.audioUri);
    account.assertCurrent();
    if (!sourceInfo.exists) throw new Error('Recording file is unavailable');
    const id = input.id ?? globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    });
    const archive = await serializeAccount('__recording_archive__', async () => {
      const bytes = await getArchivedRecordingBytes();
      account.assertCurrent();
      if (bytes + sourceInfo.size > MAX_ARCHIVED_BYTES) {
        throw new Error('Recording storage is full. Remove recordings before saving more. Pending work was retained.');
      }
      return archiveRecordingFile(input.audioUri,id);
    });
    account.assertCurrent();
    const recording: SpeechRecording = {
      id, userId: account.owner, source: input.source, transcription: input.transcription.trim(),
      referenceText: input.referenceText, language: input.language ?? 'en',
      durationSeconds: input.durationSeconds, pronunciation: input.pronunciation, fluency: input.fluency,
      overallLabel: input.overallLabel, rating: input.rating, weakSounds: input.weakSounds,
      scoreVersion: input.scoreVersion, measurement: input.measurement,
      transcriptAccuracy: input.transcriptAccuracy, fluencyMeasured: input.fluencyMeasured,
      localAudioUri: archive.localUri, mimeType: archive.mimeType, sizeBytes: archive.sizeBytes, createdAt: Date.now(),
    };
    const rows = await readIndex(account);
    rows.unshift(recording);
    await writeIndex(account, rows);
    return recording;
  });
  if (input.source === 'practice_music') {
    await savePracticeAttempt({ schemaVersion: 1, id: recording.id, ownerId: account.owner,
      activity: 'practice', exercise: 'music', reference: input.referenceText ?? input.transcription,
      transcription: input.transcription, language: recording.language, createdAt: recording.createdAt,
      durationSeconds: recording.durationSeconds ?? null, completed: true,
      measurement: { version: 'unscored-v1', kind: 'unscored', value: null, fluencyMeasured: false }, weakSounds: [] });
  }
  void syncRecordingOutbox().catch(() => undefined);
  return recording;
}

export async function listSpeechRecordings(source?: SpeechRecording['source']) {
  const account = captureAccount();
  return serializeAccount(account.owner, async () => {
    const rows = await readIndex(account);
    return source ? rows.filter(row => row.source === source) : rows;
  });
}
export async function getSpeechRecording(id: string) {
  return (await listSpeechRecordings()).find(row => row.id === id) ?? null;
}
export async function retryFailedUploads() {
  await syncRecordingOutbox(true);
}

async function removeRemote(account: Account, target: SpeechRecording) {
  const client = await assertRemoteOwner(account);
  const path = target.remoteAudioPath ?? `${account.owner}/${target.id}.${target.localAudioUri.split('.').pop() ?? 'm4a'}`;
  if (!path.startsWith(`${account.owner}/`)) throw new Error('Recording owner mismatch');
  // Delete even when a previous upload timed out before recording its success.
  const { error: rowError } = await client.rpc('delete_my_speech_recording', { p_id: target.id });
  account.assertCurrent();
  if (rowError) throw new Error('Remote deletion failed; recording retained');
  await assertRemoteOwner(account);
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([path]);
  account.assertCurrent();
  if (error) throw new Error('Remote deletion failed; recording retained');
  await deleteArchivedRecording(target.localAudioUri);
  account.assertCurrent();
}

async function processOutbox(account: Account, force: boolean) {
  const rows = (await serializeAccount(account.owner, () => readIndex(account)))
    .filter(row => (row.deletedAt || !row.syncedAt) && (force || (row.nextRetryAt ?? 0) <= Date.now()))
    .sort((a,b) => Number(!!b.deletedAt)-Number(!!a.deletedAt)).slice(0,25);
  for (const row of rows) {
    if ((!row.deletedAt && row.syncedAt) || (!force && (row.nextRetryAt ?? 0) > Date.now())) continue;
    let result: SpeechRecording | null = null;
    let failed = false;
    try {
      if (row.deletedAt) await removeRemote(account, row);
      else result = await upload(account, row);
    } catch {
      account.assertCurrent();
      failed = true;
      const retryCount = (row.retryCount ?? 0) + 1;
      result = { ...row, retryCount, nextRetryAt: Date.now() + Math.min(300000,1000 * 2 ** Math.min(8,retryCount)),
        syncError: row.deletedAt ? 'Deletion pending; retry when connected' : 'Pending upload; retry when connected' };
    }
    await serializeAccount(account.owner, async () => {
      const current = await readIndex(account);
      const index = current.findIndex(r => r.id === row.id);
      if (index < 0 || current[index].deletedAt !== row.deletedAt) return;
      if (result) current[index] = result;
      else current.splice(index,1);
      await writeIndex(account,current);
    });
    if (failed) break;
  }
}
export function syncRecordingOutbox(force = false): Promise<void> {
  const account = captureAccount();
  const active = syncing.get(account.owner);
  if (active?.generation === account.generation) return force ? active.promise.then(() => {
    account.assertCurrent(); return syncRecordingOutbox(true);
  }) : active.promise;
  const promise = processOutbox(account,force);
  syncing.set(account.owner,{ generation: account.generation, promise });
  void promise.finally(() => { if (syncing.get(account.owner)?.promise === promise) syncing.delete(account.owner); }).catch(() => undefined);
  return promise;
}
export async function deleteSpeechRecording(id: string) {
  const account = captureAccount();
  await serializeAccount(account.owner, async () => {
    const rows = await readIndex(account);
    const target = rows.find(row => row.id === id);
    if (!target) return;
    target.deletedAt ??= Date.now(); target.nextRetryAt = 0;
    await writeIndex(account,rows);
  });
  await deletePracticeAttempt(id);
  await syncRecordingOutbox(true);
  await syncRecordingOutbox(true); // Flush a tombstone queued while an upload was already running.
  if (await getSpeechRecording(id)) throw new Error('Remote deletion failed; deletion is queued for retry');
}
export const recordingsRepository = {
  save: saveSpeechRecording, list: listSpeechRecordings, get: getSpeechRecording,
  delete: deleteSpeechRecording, retrySync: retryFailedUploads, syncPending: syncRecordingOutbox,
};
