export type SpeechFeature = 'tts' | 'tts_request' | 'playback' | 'asr' | 'scoring' | 'translation';
type Measurement = { requestId: string; feature: SpeechFeature; elapsedMs: number;
  outcome: 'ok' | 'failed' | 'cancelled' | 'cache_hit'; recordedAt: number };
const recent: Measurement[] = [];
/** Bounded, on-device metadata only. Never accept text, audio, URLs, account IDs or raw errors. */
export function measureSpeech(feature: SpeechFeature) {
  const started = Date.now();
  const requestId = `speech-${started.toString(36)}-${Math.random().toString(36).slice(2,10)}`;
  let finished = false;
  return (outcome: Measurement['outcome']) => {
    if (finished) return;
    finished = true;
    recent.push({ requestId, feature, elapsedMs: Math.max(0,Date.now()-started), outcome, recordedAt:Date.now() });
    if (recent.length > 100) recent.splice(0,recent.length-100);
  };
}
export const getSpeechDiagnostics = () => recent.map(event => ({ ...event }));
export const clearSpeechDiagnostics = () => { recent.length = 0; };
