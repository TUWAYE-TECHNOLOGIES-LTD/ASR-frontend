import { backendAuthHeaders } from "./backend-auth";
import * as FileSystem from "expo-file-system/legacy";
import { EncodingType } from "expo-file-system/legacy";
import { languageStore } from "../store/language.store";
import { TTS_POST_URL } from "../constants/config";
import { accountStorage, captureAccount } from './account-storage';
import { AudioCache } from './audio-cache';
import { backendLanguage, SPEECH_POLICY, speechFailureMessage } from './speech-policy';
import { measureSpeech } from './speech-diagnostics';

const TIMEOUT_MS = 240_000; // Bounded cold-start allowance; measure after deployment.

/**
 * Calls the Luganda TTS API and returns a local file URI for playback.
 * Writing to a temp file is required for Android — data URIs don't play reliably.
 */
export interface Viseme {
  start: number;
  end: number;
  value: string;
}

export interface TTSResult {
  uri: string;
  visemes: Viseme[];
}

async function requestSpeech(
  text: string,
  language?: "en" | "lug" | "sw",
  signal?: AbortSignal,
): Promise<TTSResult> {
  const account = captureAccount();
  const trimmed = text.trim();
  if (!trimmed || trimmed === "." || trimmed.replace(/[^a-zA-Z]/g, "").length < 1) {
    throw new Error(
      "Nothing to speak. Please provide valid text or letters first.",
    );
  }

  const rawLang = language ?? languageStore.getState().language;
  const lang = (rawLang === "lug") ? "lug" : (rawLang === "sw") ? "sw" : "en";
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort',cancel,{ once:true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let fileUri: string | undefined;
  let finishRequest: ReturnType<typeof measureSpeech> | undefined;

  try {
    const auth = await backendAuthHeaders();
    account.assertCurrent();
    if (controller.signal.aborted) throw new Error('Audio request cancelled');
    finishRequest=measureSpeech('tts_request');
    const response = await fetch(TTS_POST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth },
      body: JSON.stringify({ text: trimmed, language: lang, include_visemes: true }),
      signal: controller.signal,
    });
    account.assertCurrent();

    if (!response.ok) {
      throw new Error(speechFailureMessage(response.status));
    }

    const contentType = response.headers.get("content-type") ?? "";
    let base64: string;
    let visemes: Viseme[] = [];

    if (contentType.includes("audio/")) {
      // Raw audio bytes from GET endpoint
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      base64 = btoa(binary);
    } else {
      const data = await response.json();
      if (data.visemes) {
        visemes = data.visemes;
      }
      if (data.audio_base64) {
        base64 = data.audio_base64;
      } else if (data.audio) {
        base64 = data.audio;
      } else {
        throw new Error("TTS response did not contain audio data");
      }
    }

    // Write to a temp WAV file — Android requires a real file URI for playback
    account.assertCurrent();
    if (controller.signal.aborted) throw new Error('Audio request cancelled');
    if (typeof base64 !== 'string' || base64.length > 64 * 1024 * 1024) throw new Error('TTS audio exceeds the playback limit');
    const directory = `${FileSystem.cacheDirectory}tuwaye-tts-v2/${encodeURIComponent(account.owner)}/`;
    await FileSystem.makeDirectoryAsync(directory,{ intermediates:true });
    fileUri = `${directory}${Date.now()}-${Math.random().toString(36).slice(2)}.wav`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: EncodingType.Base64,
    });

    // Verify the file was written successfully
    const info = await FileSystem.getInfoAsync(fileUri);
    account.assertCurrent();
    if (controller.signal.aborted) throw new Error('Audio request cancelled');
    if (!info.exists || info.size === 0) {
      throw new Error("Audio file write failed or is empty.");
    }

    finishRequest('ok'); return { uri: fileUri, visemes };
  } catch (err: any) {
    finishRequest?.(signal?.aborted ? 'cancelled' : 'failed');
    if (fileUri) await FileSystem.deleteAsync(fileUri,{ idempotent:true }).catch(() => undefined);
    if (signal?.aborted) throw new Error('Audio request cancelled');
    if (controller.signal.aborted || err.name === "AbortError") {
      throw new Error("TTS timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
  }
}
let currentCache: { owner: string; generation: number; cache: AudioCache } | null = null;
async function pruneManagedFiles(assertCurrent: () => void) {
  const root = `${FileSystem.cacheDirectory}tuwaye-tts-v2/`;
  if (!(await FileSystem.getInfoAsync(root)).exists) return;
  const files: { uri: string; bytes: number; at: number }[] = [];
  for (const owner of await FileSystem.readDirectoryAsync(root)) {
    const directory = `${root}${owner}/`;
    const directoryInfo = await FileSystem.getInfoAsync(directory);
    assertCurrent();
    if (!directoryInfo.exists || !directoryInfo.isDirectory) continue;
    for (const name of await FileSystem.readDirectoryAsync(directory)) {
      const uri = `${directory}${name}`;
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists && !info.isDirectory) files.push({ uri,bytes:info.size,at:info.modificationTime ? info.modificationTime*1000 : Date.now() });
    }
  }
  files.sort((a,b) => b.at-a.at);
  let bytes=0;
  for (let i=0;i<files.length;i++) {
    const file=files[i];
    if (i>=SPEECH_POLICY.cacheMaxEntries || bytes+file.bytes>SPEECH_POLICY.cacheMaxBytes || Date.now()-file.at>SPEECH_POLICY.cacheTtlMs) {
      assertCurrent();
      await FileSystem.deleteAsync(file.uri,{ idempotent:true });
    } else bytes+=file.bytes;
  }
}
export function cancelPendingSpeech() {
  currentCache?.cache.dispose(); currentCache = null;
}
export async function synthesizeSpeech(text: string, language?: 'en' | 'lug' | 'sw',
  options?: { signal?: AbortSignal; scope?: 'exercise' | 'private' }): Promise<TTSResult> {
  if (text.trim().length > 500) throw new Error('Please speak messages of up to 500 characters at a time.');
  const account = captureAccount();
  const finish = measureSpeech('tts');
  if (!currentCache || currentCache.owner !== account.owner || currentCache.generation !== account.generation) {
    cancelPendingSpeech();
    const storage = accountStorage();
    const directory = `${FileSystem.cacheDirectory}tuwaye-tts-v2/${encodeURIComponent(account.owner)}/`;
    const cache = new AudioCache({ maxEntries:SPEECH_POLICY.cacheMaxEntries,maxBytes:SPEECH_POLICY.cacheMaxBytes,
      ttlMs:SPEECH_POLICY.cacheTtlMs, assertCurrent:account.assertCurrent,
      read:async () => {
        const raw = await storage.getItem('tts-cache-v2');
        try { const rows=raw ? JSON.parse(raw) : []; return Array.isArray(rows) ? rows.filter(row => typeof row.key==='string' && typeof row.audio?.uri==='string' && Number.isFinite(row.createdAt) && Number.isFinite(row.usedAt)) : []; }
        catch { return []; } // Disposable cache metadata is not durable patient history.
      },
      write:async rows => { await storage.setItem('tts-cache-v2',JSON.stringify(rows)); await pruneManagedFiles(account.assertCurrent); },
      size:async uri => { if (!uri.startsWith(directory)) return 0; const info = await FileSystem.getInfoAsync(uri); return info.exists ? info.size : 0; },
      remove:async uri => { if (uri.startsWith(directory)) await FileSystem.deleteAsync(uri,{ idempotent:true }); },
    });
    currentCache = { owner:account.owner,generation:account.generation,cache };
  }
  let generated = false;
  const lang = backendLanguage(language ?? languageStore.getState().language);
  // Case/punctuation are significant. Private AAC phrases never join exercise prefetch.
  const key = JSON.stringify([SPEECH_POLICY.voiceVersion,options?.scope ?? 'private',lang,text.trim()]);
  try {
    const result = await currentCache.cache.get(key, signal => { generated = true; return requestSpeech(text,lang,signal); },options?.signal);
    account.assertCurrent(); finish(generated ? 'ok' : 'cache_hit'); return result;
  } catch (error) { finish(options?.signal?.aborted ? 'cancelled' : 'failed'); throw error; }
}
/** Authenticated synthesis returns a local playback file, never a public text URL. */
export const ttsService = { synthesizeSpeech };
