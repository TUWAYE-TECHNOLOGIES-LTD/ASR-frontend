/* Compile with synthetic targets only. This artifact is never distributable. */
const {execFileSync}=require('node:child_process');
const {resolveEnvironment}=require('../src/config/environment.cjs');
const productionTargets=require('../src/config/production-targets.json');
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('EXPO_PUBLIC_')));
Object.assign(env,{CI:'1',EXPO_NO_DOTENV:'1',EAS_BUILD_PROFILE:'preview',EXPO_PUBLIC_APP_ENV:'staging',
  EXPO_PUBLIC_SUPABASE_URL:'https://ci-beta.supabase.co',EXPO_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_ci_fixture',
  EXPO_PUBLIC_SUPABASE_PROJECT_REF:'ci-beta',EXPO_PUBLIC_MODAL_HOST_PREFIX:'fixture--beta',
  EXPO_PUBLIC_TRANSLATION_ENABLED:'false',EXPO_PUBLIC_TTS_PREFETCH_ENABLED:'false'});
for(const key of ['ASR','TTS_POST','SCORE','REALTIME_ASR']) env[`EXPO_PUBLIC_${key}_URL`]=`${key==='REALTIME_ASR'?'wss':'https'}://fixture--beta-${key.toLowerCase().replaceAll('_','-')}.modal.run`;
const result=resolveEnvironment(env,{strict:true,productionTargets});
if(result.issues.length) throw new Error(result.issues.join('\n'));
execFileSync(process.execPath,[require.resolve('expo/bin/cli'),'export','--platform','web','--output-dir','dist/smoke'],{env,stdio:'inherit'});
