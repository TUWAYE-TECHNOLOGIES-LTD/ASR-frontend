import { captureAccount } from '../services/account-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { synthesizeSpeech } from '../services/tts.service';
import { backendLanguage, SPEECH_POLICY } from '../services/speech-policy';
import { stopActiveRecorder } from '../services/audio-session';
import { measureSpeech } from '../services/speech-diagnostics';
import { isPublicCoreUri } from '../src/features/communication/services/public-core';

let activePlayer: ReturnType<typeof createAudioPlayer> | null = null;
let activeRequest: AbortController | null = null;
let activeDone: (() => void) | null = null;
let revision = 0;

/** Public offline reader accepts only fixed downloaded core-pack file paths. */
export async function playPublicCoreAudio(uri:string,options?:{onPlaying?:()=>void;onDone?:()=>void}):Promise<void> {
  if(!isPublicCoreUri(uri))throw new Error('Invalid public message audio.');
  stopSpeech();const ticket=revision;
  let finished=false;
  const done=()=>{if(finished)return;finished=true;if(activeDone===done)activeDone=null;options?.onDone?.();};
  activeDone=done;
  try {
    await stopActiveRecorder();
    if(ticket!==revision)return;
    await setAudioModeAsync({allowsRecording:false,playsInSilentMode:true});
    if(ticket!==revision)return;
    const player=createAudioPlayer({uri});activePlayer=player;
    const listener=player.addListener('playbackStatusUpdate',status=>{
      if(ticket!==revision){listener.remove();return;}
      if(status.playing)options?.onPlaying?.();
      if(status.didJustFinish){listener.remove();player.release();if(activePlayer===player)activePlayer=null;done();}
    });
    player.play();
  } catch(error){done();throw error;}
}

export function isSinglePhoneme(text: string) { return /^\/[^/]+\/$/.test(text.trim()) || text.trim().length === 1; }

/** Optional public-exercise prefetch only. No automatic private-message synthesis. */
export function prefetchSpeech(text: string, lang: string): () => void {
  const controller = new AbortController();
  if (typeof document === 'undefined' && SPEECH_POLICY.prefetchEnabled && text.trim() && !isSinglePhoneme(text)) {
    void synthesizeSpeech(text,backendLanguage(lang),{ scope:'exercise',signal:controller.signal }).catch(() => undefined);
  }
  return () => controller.abort();
}
export function prefetchBatch(texts: string[], lang: string): () => void {
  // Speculation is capped at the current item, even if an old caller supplies more.
  return prefetchSpeech(texts[0] ?? '',lang);
}

type SpeechOptions = { isPhoneme?: boolean; scope?: 'exercise' | 'private'; localUri?: string; onStart?: () => void; onPlaying?: () => void; onDone?: () => void; onError?: (error: Error) => void };

export async function speakText(text: string, lang: string, options?: SpeechOptions): Promise<void> {
  stopSpeech();
  if (typeof document !== 'undefined') {
    options?.onError?.(new Error('Model audio playback is available in the installed tablet app.'));
    options?.onDone?.();
    return;
  }
  const account = captureAccount();
  const ticket = revision;
  const controller = new AbortController();
  activeRequest = controller;
  const finish = measureSpeech('playback');
  const current = () => { account.assertCurrent(); if (ticket !== revision || controller.signal.aborted) throw new Error('Playback cancelled'); };
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    finish('cancelled'); // No-op if a playing event already completed the measurement.
    if (activeDone === done) activeDone = null;
    options?.onDone?.();
  };
  activeDone = done;
  try {
    if (!text.trim()) { done(); return; }
    options?.onStart?.();
    await stopActiveRecorder();
    current();
    // All languages use our deployed model (or its downloaded audio). A device
    // voice would silently change the accent and conceal backend failures.
    const uri = options?.localUri ?? (await synthesizeSpeech(text,backendLanguage(lang),{
      scope:options?.scope ?? 'private',signal:controller.signal,
    })).uri;
    current();
    await setAudioModeAsync({ allowsRecording:false,playsInSilentMode:true });
    current();
    const player = createAudioPlayer({ uri });
    activePlayer = player;
    const listener = player.addListener('playbackStatusUpdate',status => {
      if (ticket !== revision) { listener.remove(); return; }
      if (status.playing) { finish('ok');options?.onPlaying?.(); }
      if (status.didJustFinish) {
        listener.remove(); player.release();
        if (activePlayer === player) activePlayer = null;
        done();
      }
    });
    player.play();
  } catch (error) {
    try { current(); } catch { done(); return; }
    finish('failed');
    options?.onError?.(error instanceof Error ? error : new Error('Audio playback failed'));
    done();
  }
}

/** Also invalidates pending generation: a late network response must never start playback. */
export function stopSpeech(): void {
  revision++; activeRequest?.abort(); activeRequest = null;
  const player = activePlayer; activePlayer = null;
  try { player?.pause(); player?.release(); } catch { /* Already released by native cleanup. */ }
  activeDone?.(); activeDone = null;
}
