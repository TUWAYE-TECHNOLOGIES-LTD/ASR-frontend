const {test,beforeEach,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
}).outputText,f);
test('tab hydration recovers missing state and preserves supplied history and deep links',async()=>{
  const {TabRouter}=await import('@react-navigation/routers');
  const {restoreTabState}=require('../src/shared/navigation/restoreTabState.ts');
  const original=TabRouter({initialRouteName:'home'});
  const options={routeNames:['home','settings','learning-today'],routeParamList:{},routeGetIdList:{}};
  // Reproduce the installed dependency defect, then exercise the scoped fix.
  assert.throws(()=>original.getRehydratedState(undefined,options),/stale/);
  const router={...original,...restoreTabState(original)};
  for(const missing of [undefined,null]){
    const restored=router.getRehydratedState(missing,options);
    assert.equal(restored.stale,false);
    assert.equal(restored.routes[restored.index].name,'home');
    assert.equal(restored.history.length,1);
  }
  const complete=original.getInitialState(options);
  assert.equal(router.getRehydratedState(complete,options),complete);
  const linked={stale:true,index:0,routes:[{name:'settings',params:{field:'name'}}]};
  const restored=router.getRehydratedState(linked,options);
  assert.equal(restored.routes[restored.index].name,'settings');
  assert.deepEqual(restored.routes[restored.index].params,{field:'name'});
  const replaced=router.getStateForAction(complete,{type:'REPLACE',payload:{name:'learning-today'}},options);
  assert.equal(replaced.routes[replaced.index].name,'learning-today');
});
let state,disk,files,ttsCalls,generate,client,nextId;
const store={getState:()=>state};
const nativeFiles={documentDirectory:'/documents/',getInfoAsync:async uri=>({exists:files.has(uri),size:files.get(uri)??0,isDirectory:false}),
  makeDirectoryAsync:async()=>{},copyAsync:async({from,to})=>{if(!files.has(from))throw new Error('missing');files.set(to,files.get(from));},
  deleteAsync:async uri=>{files.delete(uri);}};
const originalLoad=Module._load;
Module._load=function(name,parent,...rest){
  if(name==='@react-native-async-storage/async-storage')return {getItem:async key=>disk.get(key)??null,setItem:async(key,value)=>{disk.set(key,value);},removeItem:async key=>{disk.delete(key);}};
  if(name.endsWith('/store/auth.store'))return {useAuthStore:store};
  if(name==='expo-file-system/legacy')return nativeFiles;
  if(name.endsWith('/services/tts.service'))return {synthesizeSpeech:async(...args)=>{ttsCalls++;return generate(...args);}};
  if(name.endsWith('/services/practice-attempts.repository'))return {newAttemptId:()=>`aaaaaaaa-aaaa-4aaa-8aaa-${String(++nextId).padStart(12,'0')}`};
  if(name.endsWith('/lib/supabase'))return {getSupabase:()=>client};
  return originalLoad.call(this,name,parent,...rest);
};
const model=require('../src/features/learning/model/learning.ts');
const intake=require('../src/features/learning/model/intake.ts');
const repo=require('../src/features/learning/services/learning.repository.ts');
const pack=require('../src/features/communication/services/essential-pack.ts');
const publicCore=require('../src/features/communication/services/public-core.ts');
const controls=require('../src/features/learning/services/adult-controls.ts');
const navigation=require('../src/features/learning/model/navigation.ts');
const {accountKey}=require('../services/account-storage.ts');
beforeEach(()=>{
  state={user:{id:'A',email:'a@example.com'},generation:1,isReady:true,isAuthenticated:true};disk=new Map();files=new Map();ttsCalls=0;nextId=0;
  generate=async()=>{const uri=`/cache/${ttsCalls}.wav`;files.set(uri,100);return {uri,visemes:[]};};
  client={auth:{signInWithPassword:async()=>({data:{user:{id:'A'}},error:null})}};
  controls.useAdultControls.getState().clear();
});
after(()=>{Module._load=originalLoad;});
test('adult and child goals select different activities; invalid targets are rejected',()=>{
  const adult={...model.DEFAULT_LEARNING,goal:'words'},child={...adult,audience:'child'};
  assert.equal(model.dailyActivity(adult).id,'personal-words');assert.equal(model.dailyActivity(child).id,'discovery-play');
  assert.throws(()=>model.parseLearningProfile({...child,minutes:15}));assert.throws(()=>model.parseLearningProfile({...adult,audience:'typo'}));
});
test('primary tabs expose everyday jobs and child routes default to adult controls',()=>{
  assert.deepEqual(navigation.primaryNavigation(false).map(s=>s.title),['Home','Practice','Speak','Progress','Therapy']);
  assert.deepEqual(navigation.primaryNavigation(true).map(s=>s.title),['Home','Play','Speak','Progress','Therapy']);
  for(const route of ['settings','subscription','logout','learning-setup','communication-download','practice','unknown'])assert.equal(navigation.childRoutePolicy(route,false),'adult-controls');
  assert.equal(navigation.childRoutePolicy('home',false),'play-home');
  assert.equal(navigation.childRoutePolicy('learning-today',false),'allow');
  assert.equal(navigation.childRoutePolicy('essential-speak',false),'allow');assert.equal(navigation.childRoutePolicy('communication',false),'speak');
  assert.equal(navigation.childRoutePolicy('settings',true),'allow');
});
test('the tab catalog matches real Expo root routes with no hidden accidental tabs',()=>{
  const path=require('node:path'),root=path.resolve('app');
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(path.join(dir,item.name)):[path.join(dir,item.name)]);
  const ctx=()=>({});ctx.keys=()=>walk(root).filter(file=>/\.tsx?$/.test(file)).map(file=>'./'+path.relative(root,file).replaceAll('\\','/'));
  const tree=require('expo-router/build/getRoutes').getRoutes(ctx,{importMode:'async',ignoreRequireErrors:true,ignoreEntryPoints:true});
  assert.deepEqual(tree.children.find(r=>r.route==='(app)').children.map(r=>r.route).sort(),[...navigation.APP_ROUTES].sort());
});
test('participation rejects invented accuracy, malformed counts and mismatched audience data',async()=>{
  await assert.rejects(repo.saveParticipation({...participation(),stepsTried:999}));
  await assert.rejects(repo.saveParticipation({...participation(),audience:'child'}));
  await repo.saveParticipation({...participation(),accuracy:100,privateText:'not a supported field'});
  const row=(await repo.loadParticipation())[0];assert.equal('accuracy' in row,false);assert.equal('privateText' in row,false);
});
test('one owner cannot read another owner preferences or adopt an unowned pre-auth assessment',async()=>{
  disk.set('user_speech_assessment',JSON.stringify({audience:'child',minutes:15}));
  assert.equal((await repo.loadLearningProfile()).audience,'adult');
  await repo.saveLearningProfile({...model.DEFAULT_LEARNING,audience:'child',minutes:3});
  state={...state,user:{id:'B'},generation:2};assert.equal((await repo.loadLearningProfile()).audience,'adult');
  state={...state,user:{id:'A'},generation:3};assert.equal((await repo.loadLearningProfile()).minutes,3);
});
const participation=(id='one')=>({version:1,id,activityId:'daily-needs',audience:'adult',goal:'everyday',language:'EN',createdAt:Date.now(),seconds:60,stepsTried:2,stepsSkipped:1,support:'with-support',usefulness:'unsure'});
test('concurrent participation saves retain records and retries do not duplicate or alter them',async()=>{
  await Promise.all([repo.saveParticipation(participation('one')),repo.saveParticipation(participation('two'))]);
  await repo.saveParticipation({...participation('one'),seconds:999});
  const rows=await repo.loadParticipation();assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id==='one').seconds,60);
  assert.deepEqual(model.participationSummary(rows),{sessions:2,seconds:120,tried:4});
});
test('corrupt preferences fail explicitly without overwriting the stored data',async()=>{
  const key=accountKey('learning_profile_v1','A');disk.set(key,'broken');
  await assert.rejects(repo.loadLearningProfile());assert.equal(disk.get(key),'broken');
});
test('adult controls require verification and expire or reject a changed account',async()=>{
  assert.equal(controls.adultControlsAvailable(),false);await controls.unlockAdultControls('password');assert.equal(controls.adultControlsAvailable(),true);
  state={...state,user:{id:'B'},generation:2};assert.equal(controls.adultControlsAvailable(),false);
  state={...state,user:{id:'A',email:'a@example.com'},generation:3};assert.equal(controls.adultControlsAvailable(),false);
  await controls.unlockAdultControls('password');controls.useAdultControls.setState({grant:{owner:'A',generation:3,expiresAt:Date.now()-1}});assert.equal(controls.adultControlsAvailable(),false);
});
test('a failed or late password verification cannot unlock another account',async()=>{
  client.auth.signInWithPassword=async()=>{state={...state,user:{id:'B'},generation:2};return {data:{user:{id:'A'}},error:null};};
  await assert.rejects(controls.unlockAdultControls('password'));assert.equal(controls.adultControlsAvailable(),false);
});
test('downloaded phrases remain playable without the disposable cache or another inference request',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});assert.equal(ttsCalls,8);
  for(const uri of files.keys())if(uri.startsWith('/cache/'))files.delete(uri);
  const saved=await pack.inspectEssentialPack();assert.equal(Object.keys(saved.ready).length,8);assert.equal(ttsCalls,8);
  assert.ok(Object.values(saved.ready).every(uri=>uri.startsWith('/documents/essential_english_v1/A/')&&uri.endsWith('.wav')));
});
test('B cannot use A downloaded speech; missing files are not advertised as ready',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});
  const a=await pack.inspectEssentialPack();files.delete(a.ready.hello);assert.equal(Object.keys((await pack.inspectEssentialPack()).ready).length,7);
  state={...state,user:{id:'B'},generation:2};assert.equal(Object.keys((await pack.inspectEssentialPack()).ready).length,0);
});
test('the public reader works signed out and contains only fixed public phrases, with no owner data',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});
  state={user:null,isAuthenticated:false,isReady:true,generation:2};
  const publicPack=await publicCore.readPublicCorePack();assert.equal(Object.keys(publicPack).length,8);
  assert.ok(Object.values(publicPack).every(uri=>uri.startsWith('/documents/public_core_english_v1/')));
  assert.equal(ttsCalls,8);assert.equal(publicCore.isPublicCoreUri('/documents/essential_english_v1/A/help.wav'),false);
});
test('removing account audio preserves the public communication pack',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});await pack.removeEssentialPack();
  assert.equal(Object.keys((await pack.inspectEssentialPack()).ready).length,0);assert.equal(Object.keys(await publicCore.readPublicCorePack()).length,8);
});
test('public download removal does not remove account-owned audio',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});await publicCore.removePublicCorePack(()=>{});
  assert.equal(Object.keys(await publicCore.readPublicCorePack()).length,0);assert.equal(Object.keys((await pack.inspectEssentialPack()).ready).length,8);
});
test('cancelled and failed updates preserve the complete existing offline pack',async()=>{
  await pack.downloadEssentialPack(new AbortController().signal,()=>{});const original=await pack.inspectEssentialPack();
  const controller=new AbortController();
  await assert.rejects(pack.downloadEssentialPack(controller.signal,n=>{if(n===2)controller.abort();}));
  assert.deepEqual((await pack.inspectEssentialPack()).ready,original.ready);
  assert.equal([...files.keys()].filter(uri=>uri.startsWith('/documents/essential_english_v1/')).length,8);
});
test('switching accounts while synthesis is pending prevents publishing an offline pack',async()=>{
  generate=async()=>{state={...state,user:{id:'B'},generation:2};files.set('/cache/old.wav',100);return {uri:'/cache/old.wav'};};
  await assert.rejects(pack.downloadEssentialPack(new AbortController().signal,()=>{}));
  assert.equal(ttsCalls,1);assert.equal(disk.has(accountKey('essential_english_pack_v1','A')),false);assert.equal(disk.has(accountKey('essential_english_pack_v1','B')),false);
});
test('a corrupt audio manifest can be replaced; oversized audio is rejected without publishing',async()=>{
  disk.set(accountKey('essential_english_pack_v1','A'),'broken');await pack.downloadEssentialPack(new AbortController().signal,()=>{});
  const original=await pack.inspectEssentialPack();generate=async()=>{files.set('/cache/large.wav',3*1024*1024);return {uri:'/cache/large.wav'};};
  await assert.rejects(pack.downloadEssentialPack(new AbortController().signal,()=>{}));assert.deepEqual((await pack.inspectEssentialPack()).ready,original.ready);
});
test('learner setup parses valid inputs, supports deferral, and rejects invalid combinations',async()=>{
  const valid={version:1,status:'complete',recipient:'self',ageBand:'18to64',languages:['EN','LG'],interfaceLanguage:'EN',speechLanguage:'LG',communication:'speech',withSupport:false,noticeAccepted:true};
  assert.deepEqual(intake.parseIntake(valid),valid);
  assert.deepEqual(intake.parseIntake({version:1,status:'deferred'}),{version:1,status:'deferred'});
  assert.throws(()=>intake.parseIntake({...valid,recipient:'child',ageBand:'18to64'}));
  assert.throws(()=>intake.parseIntake({...valid,languages:['EN'],speechLanguage:'SW'}));
  assert.throws(()=>intake.parseIntake({...valid,noticeAccepted:false}));
  await repo.saveLearningProfile({...model.DEFAULT_LEARNING,intake:{version:1,status:'deferred'}});
  const loaded=await repo.loadLearningProfile();
  assert.equal(loaded.intake?.status,'deferred');
});
test('complete setup round-trips as owned learning preferences and cannot leak to another account',async()=>{
  const details={version:1,status:'complete',recipient:'self',ageBand:'prefer-not',languages:['EN','LG'],interfaceLanguage:'EN',speechLanguage:'LG',communication:'typing',withSupport:true,noticeAccepted:true};
  await repo.saveLearningProfile({...model.DEFAULT_LEARNING,goal:'words',intake:details});
  const own=await repo.loadLearningProfile();assert.deepEqual(own.intake,details);assert.equal(own.goal,'words');
  state={...state,user:{id:'B'},generation:2};
  assert.equal((await repo.loadLearningProfile()).intake,undefined);
  assert.throws(()=>model.parseLearningProfile({...model.DEFAULT_LEARNING,audience:'child',intake:details}));
});


