const {test,beforeEach,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
let state,disk,profiles,records,offline,beforeRpc,requests,writeWait;
const copy=x=>JSON.parse(JSON.stringify(x));
function query(run){const q={headers:{},setHeader(k,v){this.headers[k]=v;return this;},then(resolve,reject){return Promise.resolve().then(()=>run(this.headers.Authorization)).then(resolve,reject);}};return q;}
const actor=header=>{assert.match(header,/^Bearer token-/);return header.slice('Bearer token-'.length);};
const client={auth:{getSession:async()=>({data:{session:{user:{id:state.user.id},access_token:`token-${state.user.id}`}},error:null})},
 from(table){const filters={};let start=0,end=499;const q=query(header=>{const who=actor(header);if(offline)return {error:{message:'offline'},data:null};
  if(table==='learning_profiles')return {data:profiles.get(who)??null,error:null};
  if(table==='learning_participation')return {data:[...records.values()].filter(r=>r.owner_id===who).sort((a,b)=>a.id.localeCompare(b.id)).slice(start,end+1),error:null};
  if(table==='assigned_tasks'){assert.equal(filters.patient_id,who);return {data:who==='A'?[{id:'legacy',task_type:'music',content_reference:'Rain sounds',notes:'Listen together'}]:[],error:null};}
  throw new Error(`Unexpected table ${table}`);
 });q.select=()=>q;q.eq=(key,value)=>{filters[key]=value;return q;};q.order=()=>q;q.limit=()=>q;q.maybeSingle=()=>q;q.range=(a,b)=>{start=a;end=b;return q;};return q;},
 rpc(name,args){return query(async header=>{const who=actor(header);requests.push({name,args:copy(args),who});if(beforeRpc)await beforeRpc(name,args);if(offline)return {error:{message:'offline'},data:null};
  if(name==='commit_learning_profile'){
   const prior=profiles.get(who);
   if(prior&&JSON.stringify(prior.profile)!==JSON.stringify(args.p_profile)&&prior.revision!==args.p_expected_revision)return {data:{status:'conflict',record:copy(prior)},error:null};
   const record={owner_id:who,profile:args.p_profile,revision:(prior?.revision??0)+1,management:args.p_management,managed_acknowledged_at:args.p_managed_ack?'now':null};profiles.set(who,copy(record));return {data:{status:'saved',record},error:null};
  }
  if(name==='commit_learning_participation'){
   let r=records.get(args.p_id);if(r&&r.owner_id!==who)return {error:{message:'denied'},data:null};
   if(!r){r={id:args.p_id,owner_id:who,payload:args.p_payload,deleted:args.p_deleted};records.set(args.p_id,r);}
   if(args.p_deleted){r.deleted=true;r.payload=null;}return {data:{deleted:r.deleted},error:null};
  }throw new Error(`Unexpected RPC ${name}`);
 });},};
const originalLoad=Module._load;
Module._load=function(name,parent,...rest){
 if(name==='@react-native-async-storage/async-storage')return {getItem:async key=>disk.get(key)??null,setItem:async(key,value)=>{if(writeWait)await writeWait(key);disk.set(key,value);}};
 if(name.endsWith('/store/auth.store'))return {useAuthStore:{getState:()=>state}};
 if(name.endsWith('/lib/supabase'))return {getSupabase:()=>client};
 return originalLoad.call(this,name,parent,...rest);
};
const repo=require('../src/features/learning/services/learning.repository.ts'),model=require('../src/features/learning/model/learning.ts');
const care=require('../src/features/learning/services/care.service.ts');
const {accountKey}=require('../services/account-storage.ts');
beforeEach(()=>{state={user:{id:'A'},generation:1,isAuthenticated:true,isReady:true};disk=new Map();profiles=new Map();records=new Map();requests=[];offline=false;beforeRpc=null;writeWait=null;});
after(()=>{Module._load=originalLoad;});
const row=(id='11111111-1111-4111-8111-111111111111')=>({version:1,id,activityId:'daily-needs',audience:'adult',goal:'everyday',language:'EN',createdAt:Date.now(),seconds:30,stepsTried:2,stepsSkipped:1,support:'independent',usefulness:'useful'});
const seed=async()=>{await repo.saveLearningProfile({...model.DEFAULT_LEARNING});await repo.syncLearning(true);};
const completedIntake={version:1,status:'complete',recipient:'self',ageBand:'prefer-not',languages:['EN'],interfaceLanguage:'EN',speechLanguage:'EN',communication:'speech',withSupport:false,noticeAccepted:true};
test('completed setup survives an update offline and restores from the account after reinstall',async()=>{
 await repo.saveLearningProfile({...model.DEFAULT_LEARNING,intake:completedIntake});await repo.syncLearning(true);
 offline=true;assert.deepEqual((await repo.restoreLearningProfile()).intake,completedIntake);
 offline=false;disk.clear();assert.deepEqual((await repo.restoreLearningProfile()).intake,completedIntake);
 assert.equal(requests.filter(r=>r.name==='commit_learning_profile').length,1);
});
test('Later persists across restart and cloud restoration without adopting another account decision',async()=>{
 await repo.saveLearningProfile({...model.DEFAULT_LEARNING,intake:{version:1,status:'deferred'}});await repo.syncLearning(true);
 assert.equal((await repo.restoreLearningProfile()).intake.status,'deferred');disk.clear();
 assert.equal((await repo.restoreLearningProfile()).intake.status,'deferred');
 state={...state,user:{id:'B'},generation:2};assert.equal((await repo.restoreLearningProfile()).intake,undefined);
});
test('a fresh installation waits for account restoration and does not assume offline means new user',async()=>{
 offline=true;await assert.rejects(repo.restoreLearningProfile(),/saved setup could not be checked/i);
 offline=false;assert.equal((await repo.restoreLearningProfile()).intake,undefined);
 assert.ok((await repo.getLearningSyncStatus()).lastSyncedAt);
});
test('existing music assignments keep their instructions and stay bound to the patient account',async()=>{
 assert.deepEqual(await care.loadExistingAssignments(),[{id:'legacy',task_type:'music',content_reference:'Rain sounds',notes:'Listen together'}]);
 state={...state,user:{id:'B'},generation:2};assert.deepEqual(await care.loadExistingAssignments(),[]);
});
test('offline saves persist; retries restore on another device without changing immutable IDs',async()=>{
 offline=true;await repo.saveLearningProfile({...model.DEFAULT_LEARNING});const attempt=row();await repo.saveParticipation(attempt);await repo.syncLearning(true);
 assert.equal((await repo.loadParticipation())[0].id,attempt.id);assert.ok((await repo.getLearningSyncStatus()).pending>0);
 offline=false;await repo.syncLearning(true);assert.equal((await repo.getLearningSyncStatus()).pending,0);assert.equal(records.size,1);
 disk.clear();assert.equal((await repo.loadParticipation()).length,0);await repo.syncLearning(true);assert.deepEqual(await repo.loadParticipation(),[attempt]);
});
test('a cloud preference conflict requires an explicit choice',async()=>{
 await seed();await repo.saveLearningProfile({...model.DEFAULT_LEARNING,minutes:10});
 profiles.set('A',{...profiles.get('A'),revision:2,profile:{...model.DEFAULT_LEARNING,minutes:15}});
 await repo.syncLearning(true);assert.equal((await repo.getLearningSyncStatus()).conflict,true);assert.equal((await repo.loadLearningProfile()).minutes,10);
 await repo.resolveLearningConflict('cloud');assert.equal((await repo.loadLearningProfile()).minutes,15);assert.equal((await repo.getLearningSyncStatus()).pending,0);
});
test('keeping device preferences uses the acknowledged cloud revision',async()=>{
 await seed();await repo.saveLearningProfile({...model.DEFAULT_LEARNING,minutes:10});profiles.set('A',{...profiles.get('A'),revision:2,profile:{...model.DEFAULT_LEARNING,minutes:15}});
 await repo.syncLearning(true);await repo.resolveLearningConflict('device');await repo.syncLearning(true);assert.equal(profiles.get('A').profile.minutes,10);
});
test('child legacy preferences stay local until managed-use acknowledgement',async()=>{
 disk.set(accountKey('learning_profile_v1','A'),JSON.stringify({...model.DEFAULT_LEARNING,audience:'child'}));await repo.syncLearning(true);
 assert.equal(profiles.has('A'),false);assert.match((await repo.getLearningSyncStatus()).error,/managed use/i);
 await repo.saveLearningProfile({...model.DEFAULT_LEARNING,audience:'child'},{management:'caregiver_declared',acknowledged:true});await repo.syncLearning(true);assert.equal(profiles.get('A').management,'caregiver_declared');
});
test('switching accounts during a profile RPC cannot persist A preferences under B',async()=>{
 await repo.saveLearningProfile({...model.DEFAULT_LEARNING,minutes:10});
 beforeRpc=async()=>{state={...state,user:{id:'B'},generation:2};};
 await assert.rejects(repo.syncLearning(true));assert.equal(requests[0].who,'A');assert.equal(profiles.has('B'),false);assert.equal((await repo.loadLearningProfile()).minutes,5);
});
test('a deletion during upload remains pending and wins on the next sync',async()=>{
 await seed();const attempt=row();await repo.saveParticipation(attempt);
 beforeRpc=async(name)=>{if(name==='commit_learning_participation'){beforeRpc=null;await repo.deleteParticipation(attempt.id);}};
 await repo.syncLearning(true);assert.equal((await repo.loadParticipation()).length,0);assert.ok((await repo.getLearningSyncStatus()).pending>0);
 await repo.syncLearning(true);assert.equal(records.get(attempt.id).deleted,true);assert.equal((await repo.getLearningSyncStatus()).pending,0);
});
test('server tombstones prevent a queued create restoring a deleted activity',async()=>{
 await seed();const attempt=row();await repo.saveParticipation(attempt);records.set(attempt.id,{id:attempt.id,owner_id:'A',payload:null,deleted:true});
 await repo.syncLearning(true);assert.equal((await repo.loadParticipation()).length,0);
});
test('a stale active cloud read cannot revive an acknowledged local deletion',async()=>{
 await seed();const attempt=row();await repo.saveParticipation(attempt);await repo.syncLearning(true);await repo.deleteParticipation(attempt.id);await repo.syncLearning(true);
 records.set(attempt.id,{id:attempt.id,owner_id:'A',payload:attempt,deleted:false});await repo.syncLearning(true);
 assert.equal((await repo.loadParticipation()).length,0);assert.ok((await repo.getLearningSyncStatus()).pending>0);
});
test('legacy owner-scoped history migrates and deletion also clears its recovery source',async()=>{
 const attempt=row(),key=accountKey('learning_participation_v1','A');disk.set(key,JSON.stringify([attempt]));
 assert.deepEqual(await repo.loadParticipation(),[attempt]);await repo.deleteParticipation(attempt.id);
 assert.deepEqual(JSON.parse(disk.get(key)),[]);assert.equal((await repo.loadParticipation()).length,0);
});
test('network work does not hold the local write queue and failed calls back off',async()=>{
 await seed();const attempt=row();await repo.saveParticipation(attempt);
 let release,started;const gate=new Promise(r=>{release=r;}),ready=new Promise(r=>{started=r;});
 beforeRpc=async(name)=>{if(name==='commit_learning_participation'){started();await gate;}};
 const sync=repo.syncLearning(true);await ready;await repo.saveParticipation(row('22222222-2222-4222-8222-222222222222'));release();await sync;
 offline=true;await repo.syncLearning(true);const count=requests.length;await repo.syncLearning();assert.equal(requests.length,count);
});
