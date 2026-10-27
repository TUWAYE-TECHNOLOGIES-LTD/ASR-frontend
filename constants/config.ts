/** Compatibility facade. New configuration code belongs in src/config. */
import { runtime } from '../src/config/runtime';
export const API_BASE_URL = runtime.endpoints.asr;
export const TTS_BASE_URL = runtime.endpoints.tts;
export const TTS_POST_URL = runtime.endpoints.ttsPost;
export const REALTIME_ASR_WS_URL = runtime.endpoints.realtime;
export const TRANSLATE_BASE_URL = runtime.endpoints.translate;
export const SCORE_BASE_URL = runtime.endpoints.score;
export const SUPABASE_URL = runtime.supabaseUrl;
export const SUPABASE_ANON_KEY = runtime.supabaseKey;
export const IS_SUPABASE_CONFIGURED = runtime.configured;
export const DEV_AUTH_BYPASS = false;
export const ENDPOINTS = { transcribe:API_BASE_URL,tts:TTS_BASE_URL,score:SCORE_BASE_URL,
  realtimeTranscribe:REALTIME_ASR_WS_URL,translate:TRANSLATE_BASE_URL };
