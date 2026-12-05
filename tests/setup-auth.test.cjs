const {test,beforeEach,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const {Buffer}=require('node:buffer');
const {resolveEnvironment}=require('../src/config/environment.cjs');
const productionTargets=require('../src/config/production-targets.json');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},
}).outputText,f);
require.extensions['.tsx']=require.extensions['.ts'];
const {parseAuthCallback}=require('../src/features/auth/services/callback-parser.ts');
function environment(name='staging') {
  const input={EXPO_PUBLIC_APP_ENV:name,EXPO_PUBLIC_SUPABASE_URL:'https://beta-project.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY:'sb_publishable_fixture',EXPO_PUBLIC_SUPABASE_PROJECT_REF:'beta-project',EXPO_PUBLIC_MODAL_HOST_PREFIX:'fixture--beta'};
  for(const key of ['ASR','TTS_POST','SCORE','REALTIME_ASR']) input[`EXPO_PUBLIC_${key}_URL`]=`${key==='REALTIME_ASR'?'wss':'https'}://fixture--beta-${key.toLowerCase().replaceAll('_','-')}.modal.run`;
  return input;
}
test('release configuration has no implicit Modal fallback and accepts explicit staging targets',()=>{
  assert.deepEqual(resolveEnvironment(environment(),{productionTargets}).issues,[]);
  const input=environment();delete input.EXPO_PUBLIC_ASR_URL;
  const result=resolveEnvironment(input,{productionTargets});assert.equal(result.configured,false);assert.equal(result.endpoints.asr,'');
});
test('staging refuses production targets even with matching pins',()=>{
  const input=environment();input.EXPO_PUBLIC_SUPABASE_URL=`https://${productionTargets.supabaseProjectRef}.supabase.co`;
  input.EXPO_PUBLIC_SUPABASE_PROJECT_REF=productionTargets.supabaseProjectRef;
  input.EXPO_PUBLIC_MODAL_HOST_PREFIX=productionTargets.modalHostPrefix;
  input.EXPO_PUBLIC_ASR_URL=`https://${productionTargets.modalHostPrefix}-transcribe.modal.run`;
  const result=resolveEnvironment(input,{productionTargets});assert.ok(result.issues.some(i=>i.includes('separate Supabase')));assert.ok(result.issues.some(i=>i.includes('separate Modal')));
});
test('wrong target pins, insecure URLs, credential-bearing URLs and fake auth are rejected',()=>{
  for(const changes of [
    {EXPO_PUBLIC_SUPABASE_PROJECT_REF:'wrong'},
    {EXPO_PUBLIC_ASR_URL:'http://fixture--beta-asr.modal.run'},
    {EXPO_PUBLIC_ASR_URL:'https://fixture--beta-asr.modal.run?token=private'},
    {EXPO_PUBLIC_ASR_URL:'https://fixture--beta-asr.modal.run.attacker.com'},
    {EXPO_PUBLIC_ASR_URL:'https://user:password@fixture--beta-asr.modal.run'},
    {EXPO_PUBLIC_SUPABASE_URL:'https://YOUR_PROJECT_REF.supabase.co'},
    {EXPO_PUBLIC_DEV_AUTH_BYPASS:'true'},
    {EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT:'asrfrontend://auth/callback'},
    {EXPO_PUBLIC_TRANSLATION_ENABLED:'yes'},
    {EXPO_PUBLIC_APP_ENV:'typo'},
  ]) assert.equal(resolveEnvironment({...environment(),...changes},{productionTargets}).configured,false);
});
test('service role and secret keys fail without appearing in validation messages',()=>{
  for(const secret of ['sb_secret_PRIVATE',`a.${Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')}.private`]) {
    const result=resolveEnvironment({...environment(),EXPO_PUBLIC_SUPABASE_ANON_KEY:secret});
    assert.equal(result.configured,false);assert.ok(!result.issues.join().includes(secret));
  }
  const anon=`a.${Buffer.from(JSON.stringify({role:'anon'})).toString('base64url')}.public`;
  const previous=global.atob;
  try {
    global.atob=undefined; // Native runtime need not provide the browser's decoder.
    assert.equal(resolveEnvironment({...environment(),EXPO_PUBLIC_SUPABASE_ANON_KEY:anon}).configured,true);
  } finally { global.atob=previous; }
});
test('translation requires an explicit endpoint when enabled in release builds',()=>{
  assert.equal(resolveEnvironment({...environment(),EXPO_PUBLIC_TRANSLATION_ENABLED:'true'}).configured,false);
});
test('build profiles preserve production identity and isolate staging app installations',()=>{
  const configure=require('../app.config.js');
  const saved={...process.env};
  const config={name:'Tuwaye AI',android:{package:'com.tuwaye.tuwayeai'},extra:{eas:{projectId:'existing'}}};
  try {
    for(const key of Object.keys(process.env)) if(key.startsWith('EXPO_PUBLIC_')) delete process.env[key];
    Object.assign(process.env,environment(),{EAS_BUILD_PROFILE:'preview'});
    const staging=configure({config});
    assert.equal(staging.android.package,'com.tuwaye.tuwayeai.staging');assert.equal(staging.scheme,'asrfrontend-staging');
    assert.equal(staging.extra.eas.projectId,'existing');
    process.env.EAS_BUILD_PROFILE='production';assert.throws(()=>configure({config}),/disagree/);
    process.env.EXPO_PUBLIC_APP_ENV='production';const production=configure({config});
    assert.equal(production.android.package,config.android.package);assert.equal(production.scheme,'asrfrontend');
  } finally {
    for(const key of Object.keys(process.env)) if(!(key in saved)) delete process.env[key];
    Object.assign(process.env,saved);
  }
});
const redirect='asrfrontend-staging://auth/callback';
test('callback accepts PKCE, OTP and complete legacy token links on the exact callback',()=>{
  assert.deepEqual(parseAuthCallback(`${redirect}?code=one`,redirect),{mode:'code',code:'one'});
  assert.deepEqual(parseAuthCallback(`${redirect}?token_hash=one&type=recovery`,redirect),{mode:'otp',tokenHash:'one',type:'recovery'});
  assert.equal(parseAuthCallback(`${redirect}#access_token=a&refresh_token=b&type=recovery`,redirect).recovery,true);
});
test('callback rejects other environments, ambiguous parameters, missing tokens and error links',()=>{
  for(const url of [
    'asrfrontend://auth/callback?code=private','https://attacker.com/auth/callback?code=private',
    `${redirect}?code=private#code=other`,`${redirect}?code=private&access_token=a&refresh_token=b`,
    `${redirect}#access_token=private`,`${redirect}?token_hash=private&type=invite`,
    `${redirect}?error=private&code=one`,
  ]) assert.throws(()=>parseAuthCallback(url,redirect),error=>!error.message.includes('private'));
});
let account,client,logoutCalls,request,fetchResponse,segments;
const authStore=()=>account;authStore.getState=()=>account;
const Redirect=()=>null;
const originalLoad=Module._load,originalFetch=global.fetch;
Module._load=function(name,parent,...rest){
  if(name==='expo-linking') return {createURL:()=>redirect};
  if(name==='expo-router') return {useSegments:()=>segments,Redirect};
  if(name.endsWith('/lib/supabase')) return {getSupabase:()=>client};
  if(name.endsWith('/store/auth.store')) return {useAuthStore:authStore};
  if(name.endsWith('/constants/config')) return {SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_ANON_KEY:'public',IS_SUPABASE_CONFIGURED:true};
  if(name.endsWith('/services/session-coordinator')) return {clearLogoutIntent:async()=>{},recordLogoutIntent:async()=>{logoutCalls++;},restoreApplicationSession:async()=>{}};
  return originalLoad.call(this,name,parent,...rest);
};
const flow=require('../src/features/auth/store/auth-flow.store.ts');
const email=require('../src/features/auth/services/email-auth.service.ts');
const auth=require('../services/auth.service.ts');
const {AuthGuard}=require('../components/auth/AuthGuard.tsx');
beforeEach(()=>{
  account={isReady:true,isAuthenticated:true,role:'patient',user:{id:'A'},generation:1};segments=['(app)'];logoutCalls=0;request=null;
  flow.useAuthFlowStore.getState().clear();
  fetchResponse=async()=>({ok:true,json:async()=>({id:'A'})});
  global.fetch=async(url,options)=>{request={url,options};return fetchResponse();};
  client={auth:{getSession:async()=>({data:{session:{access_token:'A-token'}}}),getUser:async()=>({data:{user:{id:'A'}},error:null}),signOut:async()=>({error:null})}};
});
after(()=>{Module._load=originalLoad;global.fetch=originalFetch;});
test('protected screens wait for verification and patient accounts cannot enter therapist routes',()=>{
  account.isReady=false;assert.equal(AuthGuard({children:'private'}),null);
  account.isReady=true;account.isAuthenticated=false;assert.equal(AuthGuard({children:'private'}).type,Redirect);
  account.isAuthenticated=true;segments=['(therapist)'];assert.equal(AuthGuard({children:'private'}).type,Redirect);
  account.role='therapist';assert.equal(AuthGuard({children:'private'}).props.children,'private');
});
test('a new account generation discards protected screen state without resetting public navigation',()=>{
  const first=AuthGuard({children:'private'});account={...account,user:{id:'B'},generation:2};
  const second=AuthGuard({children:'private'});assert.notEqual(first.key,second.key);
});
test('signup without a session returns confirmation state instead of throwing',async()=>{
  client.auth.signUp=async()=>({data:{user:{id:'A',email:'a@example.com',user_metadata:{}},session:null},error:null});
  const result=await auth.signUp({email:'a@example.com',password:'password123',fullName:'A'});assert.equal(result.needsEmailConfirmation,true);
});
test('password recovery expires and cannot be reused by another account or generation',()=>{
  flow.grantPasswordRecovery();account={...account,user:{id:'B'}};assert.throws(flow.assertPasswordRecovery);
  account={...account,user:{id:'A'},generation:2};assert.throws(flow.assertPasswordRecovery);
  flow.grantPasswordRecovery();flow.useAuthFlowStore.setState({recovery:{owner:'A',generation:2,expiresAt:Date.now()-1}});assert.throws(flow.assertPasswordRecovery);
});
test('password reset needs a recovery grant and uses the verified captured token',async()=>{
  await assert.rejects(email.completePasswordReset('password123'));assert.equal(request,null);
  flow.grantPasswordRecovery();await email.completePasswordReset('password123');
  assert.equal(request.options.headers.Authorization,'Bearer A-token');assert.equal(request.options.method,'PUT');assert.equal(logoutCalls,1);assert.equal(flow.useAuthFlowStore.getState().recovery,null);
});
test('switching accounts during verification prevents a password mutation',async()=>{
  flow.grantPasswordRecovery();client.auth.getUser=async()=>{account={...account,user:{id:'B'},generation:2};return {data:{user:{id:'A'}},error:null};};
  await assert.rejects(email.completePasswordReset('password123'));assert.equal(request,null);assert.equal(logoutCalls,0);
});
test('a late reset response cannot sign out a newer account',async()=>{
  flow.grantPasswordRecovery();fetchResponse=async()=>{account={...account,user:{id:'B'},generation:2};return {ok:true,json:async()=>({id:'A'})};};
  await assert.rejects(email.completePasswordReset('password123'));assert.equal(request.options.headers.Authorization,'Bearer A-token');assert.equal(logoutCalls,0);
});
test('server reset rejection preserves a usable grant and does not log out',async()=>{
  flow.grantPasswordRecovery();fetchResponse=async()=>({ok:false});
  await assert.rejects(email.completePasswordReset('password123'));assert.equal(logoutCalls,0);assert.ok(flow.assertPasswordRecovery());
});
test('concurrent renders share one callback exchange and grant recovery only after verification',async()=>{
  let exchanges=0,handler,unsubscribed=0;
  client.auth.onAuthStateChange=callback=>{handler=callback;return {data:{subscription:{unsubscribe:()=>{unsubscribed++;}}}};};
  client.auth.exchangeCodeForSession=async()=>{
    exchanges++;handler('PASSWORD_RECOVERY',{user:{id:'A'}});
    return {data:{session:{user:{id:'A'}}},error:null};
  };
  const a=email.completeEmailCallback(`${redirect}?code=one`),b=email.completeEmailCallback(`${redirect}?code=one`);
  assert.equal(a,b);assert.equal(await a,'recovery');assert.equal(exchanges,1);assert.equal(unsubscribed,1);assert.equal(flow.assertPasswordRecovery().owner,'A');
});
test('unverified callback sessions cannot grant password recovery',async()=>{
  client.auth.onAuthStateChange=()=>({data:{subscription:{unsubscribe:()=>{}}}});
  client.auth.verifyOtp=async()=>({data:{session:{user:{id:'B'}}},error:null});
  await assert.rejects(email.completeEmailCallback(`${redirect}?token_hash=one&type=recovery`));
  assert.equal(flow.useAuthFlowStore.getState().recovery,null);
});
