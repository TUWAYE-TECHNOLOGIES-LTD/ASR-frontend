export type AppEnvironment = 'development' | 'staging' | 'production';
export type EnvironmentResult = { environment: string; supabaseUrl: string; supabaseKey: string;
  endpoints: Record<'asr'|'tts'|'ttsPost'|'score'|'realtime'|'translate',string>; issues: string[]; configured: boolean };
export function resolveEnvironment(input: Record<string,string|undefined>, options?: {
  strict?: boolean; productionTargets?: { supabaseProjectRef:string; modalHostPrefix:string };
}): EnvironmentResult;
