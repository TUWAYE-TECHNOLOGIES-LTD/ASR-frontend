/* Offline integration checks of real TS stores/services. Only native I/O and the
 * Supabase boundary are replaced. No database, cloud deployment or device is used. */
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');

const disk = new Map();
const uploads = [], rows = new Map(), deleted = [], archived = [];
const remoteAttempts = new Map();
let serverUser, offline, pauseRead, verifyUser, rpc, archiveBytes;
const storage = {
  async getItem(key) { return disk.get(key) ?? null; },
  async setItem(key, value) { disk.set(key, value); },
  async removeItem(key) { disk.delete(key); },
};
const session = id => ({ access_token: `token-${id}`, user: { id, email: `${id}@example.test` } });
const access = id => ({ user_id: id, account_allowed: true, is_premium: id === 'A',
  is_trial: false, trial_ends_at: null, expires_at: new Date(Date.now()+86400000).toISOString(),
  plan_type: 'individual', reason: id==='A' ? 'premium_active' : 'freemium', checked_at: new Date().toISOString() });
const client = {
  auth: {
    async getSession() { return { data: { session: serverUser ? session(serverUser) : null }, error: null }; },
    async getUser(token) { return verifyUser ? verifyUser(token) : {
      data: { user: { ...session(token.slice(6)).user, user_metadata: {} } }, error: null }; },
  },
  rpc: (...args) => rpc(...args),
  storage: { from() { return {
    async upload(path) { uploads.push({ path, actor: serverUser }); return { error: offline ? { message: 'offline' } : null }; },
    async remove(paths) { return { error: offline ? { message: 'offline' } : null }; },
  }; } },
  from(table) {
    let owner;
    return {
      select() { return this; }, eq(key,value) { if (key==='user_id') owner=value; return this; },
      order() { return this; }, is() { return this; },
      async range(start,end) { return { data: offline ? null : [...remoteAttempts.values()].filter(r => r.user_id===owner).sort((a,b) => a.id.localeCompare(b.id)).slice(start,end+1), error: offline ? {message:'offline'} : null }; },
      async single() { return { data: { role: serverUser==='T'?'therapist':'patient', account_status: 'active' }, error: null }; },
      async upsert(row) { rows.set(row.id, row); return { error: null }; },
      delete() { return this; }, then(resolve) { resolve({ error: offline ? {message:'offline'} : null }); },
    };
  },
};

require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(result.outputText, filename);
};
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'react-native-url-polyfill/auto') return {}; // Node already implements URL.
  if (request === '@react-native-async-storage/async-storage') return storage;
  if (request === 'react-native') return { Platform: { OS: 'android' }, Alert: { alert() {} } };
  if (request.endsWith('/lib/supabase')) return { getSupabase: () => client };
  if (request === 'expo-file-system/legacy') return {
    EncodingType: { Base64: 'base64' },
    async getInfoAsync() { return { exists:true,size:1 }; },
    async readAsStringAsync() { if (pauseRead) await pauseRead.promise; return 'YQ=='; },
  };
  if (request.endsWith('/utils/recording-archive')) return {
    async getArchivedRecordingBytes() { return archiveBytes; },
    async archiveRecordingFile(uri, id) { archived.push(id); return { localUri: `/audio/${id}.m4a`, mimeType: 'audio/m4a', sizeBytes: 1 }; },
    async deleteArchivedRecording(uri) { deleted.push(uri); },
  };
  return originalLoad.call(this, request, parent, isMain);
};
const { useAuthStore: auth } = require('../store/auth.store.ts');
const { usePaymentStore: payment } = require('../store/payment.store.ts');
const { accountStorage, accountKey } = require('../services/account-storage.ts');
const recordings = require('../services/recordings.repository.ts');
const subscriptions = require('../services/subscription.service.ts');
const organizations = require('../services/organization.service.ts');
const coordinator = require('../services/session-coordinator.ts');
const sessions = require('../utils/sessions.ts');
const attempts = require('../services/practice-attempts.repository.ts');
const progress = require('../services/practice-progress.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(r => { resolve=r; }); return { promise, resolve }; }
function login(id) { payment.getState().revoke(); auth.getState().setUser({ id, email: `${id}@example.test` }); serverUser=id; }
const input = ownerId => ({ ownerId, audioUri: '/source.m4a', transcription: 'private speech', source: 'lets_talk' });
beforeEach(async () => {
  coordinator.invalidateAppSession(); disk.clear(); uploads.length=0; rows.clear(); deleted.length=0; archived.length=0;
  offline=false; pauseRead=null; verifyUser=null; serverUser=null; remoteAttempts.clear(); archiveBytes=0;
  rpc=async (name,args) => {
    if (name==='delete_my_speech_recording') {
      if (offline) return {data:null,error:{message:'offline'}};
      rows.delete(args.p_id); return {data:null,error:null};
    }
    if (name==='commit_practice_attempt') {
      if (offline) return {data:null,error:{message:'offline'}};
      const old=remoteAttempts.get(args.p_id);
      remoteAttempts.set(args.p_id,old ? { ...old,deleted_at:old.deleted_at ?? args.p_deleted_at } : {
        id:args.p_id,user_id:serverUser,attempt:structuredClone(args.p_attempt),deleted_at:args.p_deleted_at });
      return {data:null,error:null};
    }
    return { data: access(serverUser), error: null };
  };
  await tick();
});

test('A offline recordings remain A-owned after B signs in and retries', async () => {
  login('A'); offline=true;
  const recording=await recordings.saveSpeechRecording(input('A'));
  await recordings.syncRecordingOutbox();
  assert.ok((await recordings.getSpeechRecording(recording.id)).syncError);
  uploads.length=0; login('B'); offline=false;
  assert.deepEqual(await recordings.listSpeechRecordings(), []);
  await recordings.retryFailedUploads();
  assert.equal(uploads.length,0);
  login('A'); await recordings.retryFailedUploads();
  assert.equal(rows.get(recording.id).user_id,'A');
  assert.ok((await recordings.getSpeechRecording(recording.id)).syncedAt);
});

test('account switch during file read cannot upload A speech with B identity', async () => {
  login('A'); pauseRead=deferred();
  await recordings.saveSpeechRecording(input('A'));
  const saving=recordings.syncRecordingOutbox();
  await tick(); login('B'); pauseRead.resolve();
  await assert.rejects(saving,/Account changed/);
  assert.equal(uploads.length,0);
  assert.deepEqual(await recordings.listSpeechRecordings(),[]);
});

test('stale screen owner is rejected before archiving', async () => {
  login('B'); await assert.rejects(recordings.saveSpeechRecording(input('A')),/owner changed/);
  assert.equal(archived.length,0);
});

test('concurrent saves do not overwrite one another', async () => {
  login('A'); offline=true;
  await Promise.all([recordings.saveSpeechRecording(input('A')),recordings.saveSpeechRecording(input('A'))]);
  assert.equal((await recordings.listSpeechRecordings()).length,2);
});

test('legacy migration imports only explicitly owned recordings and retains unknown data', async () => {
  const legacy=[{ id:'known', userId:'A' },{ id:'unknown', userId:null }];
  disk.set('speech_recordings_index_v1',JSON.stringify(legacy));
  login('B'); assert.deepEqual(await recordings.listSpeechRecordings(),[]);
  login('A'); assert.equal((await recordings.listSpeechRecordings())[0].id,'known');
  assert.equal(JSON.parse(disk.get('speech_recordings_index_v1')).length,2);
});

test('failed deletion preserves local record and audio for retry', async () => {
  login('A'); const recording=await recordings.saveSpeechRecording(input('A'));
  await recordings.syncRecordingOutbox();
  offline=true;
  await assert.rejects(recordings.deleteSpeechRecording(recording.id),/deletion failed/);
  assert.equal(deleted.length,0);
  assert.ok(await recordings.getSpeechRecording(recording.id));
});

test('same account logging out and back in invalidates old captured operations', async () => {
  login('A'); const previous=accountStorage();
  coordinator.invalidateAppSession(); login('A');
  await assert.rejects(previous.setItem('quick_phrases','[]'),/Account changed/);
});

test('personal history and phrases never adopt unowned legacy values', async () => {
  disk.set('quick_phrases','["legacy private phrase"]');
  disk.set('practice_sessions','[{"id":"legacy"}]');
  login('A'); await accountStorage().setItem('quick_phrases','["A phrase"]');
  await sessions.saveSession({ ownerId:'A',type:'words',reference:'hello',transcription:'hello',pronunciation:100,fluency:100,overall:'Good',weak_sounds:[] });
  login('B'); assert.equal(await accountStorage().getItem('quick_phrases'),null);
  assert.deepEqual(await sessions.getSessions(),[]);
  assert.ok(disk.has('practice_sessions'));
  assert.ok(disk.has(accountKey('practice_attempts_v1','A')));
});

test('a delayed A entitlement cannot grant B premium', async () => {
  login('A'); const gate=deferred(); rpc=async () => ({ data:await gate.promise,error:null });
  const first=subscriptions.refreshAccess();
  login('B'); rpc=async () => ({ data:access('B'),error:null });
  await subscriptions.refreshAccess(); gate.resolve(access('A'));
  await assert.rejects(first,/Account changed/);
  assert.equal(payment.getState().ownerId,'B'); assert.equal(payment.getState().isPremium,false);
});

test('access error is explicit and cannot unlock premium', async () => {
  login('A'); rpc=async () => ({data:null,error:{message:'offline'}});
  await assert.rejects(subscriptions.refreshAccess(),/verify/);
  assert.equal(payment.getState().isPremium,false); assert.ok(payment.getState().accessError);
});

test('organization access maps to sponsored Pro and stays stable during same-owner refresh',async()=>{
  login('A');
  const sponsored={...access('A'),plan_type:'organization',org_name:'Test sponsor'};
  rpc=async()=>({data:sponsored,error:null});await subscriptions.refreshAccess();
  assert.equal(payment.getState().planType,'organisation');
  assert.equal(payment.getState().isPremium,true);
  const gate=deferred();rpc=async()=>({data:await gate.promise,error:null});
  const pending=subscriptions.refreshAccess();
  assert.equal(payment.getState().isPremium,true);
  assert.equal(payment.getState().isSyncing,true);
  gate.resolve({...sponsored,is_premium:false,reason:'org_expired'});await pending;
  assert.equal(payment.getState().isPremium,false);
});

test('organization join immediately refreshes the same authoritative Pro state',async()=>{
  login('A');verifyUser=async()=>({data:{user:{id:'A'}},error:null});
  const calls=[];
  rpc=async(name,args)=>{
    calls.push(name);
    if(name==='join_organization_by_code'){
      assert.equal(args.p_code,'SPONSOR');assert.equal(args.p_user_id,'A');
      return {data:{success:true,org_name:'Sponsor',message:'Joined'},error:null};
    }
    return {data:{...access('A'),plan_type:'organization',org_name:'Sponsor'},error:null};
  };
  const result=await organizations.joinOrganizationByCode(' sponsor ');
  assert.equal(result.success,true);
  assert.deepEqual(calls,['join_organization_by_code','get_my_app_access']);
  assert.equal(payment.getState().isPremium,true);assert.equal(payment.getState().planType,'organisation');
});

test('offline logout intent prevents old persisted Supabase credentials restoring a login', async () => {
  login('A');
  const getSession = client.auth.getSession;
  let cleanupScope;
  let sessionReads = 0;
  client.auth.signOut = async ({ scope }) => {
    cleanupScope = scope;
    return { error: { message: 'offline' } };
  };
  client.auth.getSession = async () => {
    sessionReads++;
    throw new Error('offline');
  };
  try {
    await coordinator.signOutOfApplication();
    assert.equal(cleanupScope, 'local');
    coordinator.observeSession(session('A'));
    await tick();
    await coordinator.restoreApplicationSession();
    assert.equal(sessionReads, 0);
    assert.equal(auth.getState().isAuthenticated, false);
    assert.equal(auth.getState().isReady, true);
    assert.equal(auth.getState().authError, null);
  } finally {
    client.auth.getSession = getSession;
    delete client.auth.signOut;
  }
  serverUser = 'B';
  await coordinator.clearLogoutIntent();
  await coordinator.restoreApplicationSession();
  assert.equal(auth.getState().user.id, 'B');
  assert.equal(auth.getState().isReady, true);
});

test('a failed logout intent write leaves the account available for retry', async () => {
  login('A');
  const setItem = storage.setItem;
  storage.setItem = async (key, value) => {
    if (key === 'tuwaye:explicit-signout:v1') throw new Error('storage unavailable');
    return setItem(key, value);
  };
  try {
    await assert.rejects(coordinator.signOutOfApplication(), /could not be saved.*retry/);
    assert.equal(auth.getState().user.id, 'A');
  } finally {
    storage.setItem = setItem;
  }
});

test('learner Settings opens the sign-out confirmation route', () => {
  const settings = fs.readFileSync(require.resolve('../app/(app)/settings.tsx'), 'utf8');
  assert.match(settings, /style=\{styles\.logoutBtn\}\s+onPress=\{\(\) => router\.push\("\/\(app\)\/logout"\)\}/);
});

test('late session verification cannot replace the newer account or role', async () => {
  const gate=deferred();
  verifyUser=async token => token==='token-A' ? gate.promise : {
    data:{user:{...session('T').user,user_metadata:{}}},error:null };
  serverUser='A'; coordinator.observeSession(session('A')); await tick();
  serverUser='T'; coordinator.observeSession(session('T')); await tick();
  assert.equal(auth.getState().role,'therapist');
  gate.resolve({data:{user:{...session('A').user,user_metadata:{}}},error:null}); await tick();
  assert.equal(auth.getState().user.id,'T'); assert.equal(auth.getState().role,'therapist');
});

test('network verification failure leaves a recoverable state without granting protected readiness', async () => {
  serverUser='A'; verifyUser=async () => ({data:{user:null},error:{status:0}});
  await coordinator.restoreApplicationSession();
  assert.equal(auth.getState().isReady,false); assert.match(auth.getState().authError,/connection/);
});

test('foreground permission return preserves the mounted verified account while checking it',async()=>{
  serverUser='A';await coordinator.restoreApplicationSession();
  const generation=auth.getState().generation,gate=deferred();
  verifyUser=async()=>gate.promise;
  const pending=coordinator.restoreApplicationSession({background:true});await tick();
  assert.equal(auth.getState().isReady,true);assert.equal(auth.getState().generation,generation);
  gate.resolve({data:{user:{...session('A').user,user_metadata:{}}},error:null});await pending;
  assert.equal(auth.getState().isReady,true);assert.equal(auth.getState().user.id,'A');
});
test('background verification does not keep readiness for a changed account or a failed check',async()=>{
  serverUser='A';await coordinator.restoreApplicationSession();
  const gate=deferred();verifyUser=async()=>gate.promise;serverUser='T';
  const pending=coordinator.restoreApplicationSession({background:true});await tick();
  assert.equal(auth.getState().isReady,false);assert.equal(auth.getState().user.id,'T');
  gate.resolve({data:{user:null},error:{status:0}});await pending;
  assert.equal(auth.getState().isReady,false);assert.ok(auth.getState().authError);
});

const attempt = (ownerId='A', extra={}) => ({ schemaVersion:1,id:attempts.newAttemptId(),ownerId,
  activity:'practice',exercise:'word',reference:'hello',transcription:'hello',language:'en',
  createdAt:Date.now(),durationSeconds:12,completed:true,weakSounds:[],
  measurement:{version:'transcript-edit-v2',kind:'transcript_match',value:80,fluencyMeasured:false},...extra });
async function flushAttempts() { await attempts.syncPracticeAttempts(); await attempts.syncPracticeAttempts(true); }

test('offline attempts persist once, back off, and retry with an immutable ID and score version', async () => {
  login('A'); offline=true; const row=attempt();
  await attempts.savePracticeAttempt(row); await attempts.syncPracticeAttempts();
  await attempts.savePracticeAttempt({...row,transcription:'must not overwrite'});
  await attempts.syncPracticeAttempts();
  let state=JSON.parse(disk.get(accountKey('practice_attempts_v1','A')));
  assert.equal(state.records.length,1); assert.equal(state.records[0].retries,1);
  assert.ok(state.records[0].nextRetryAt>Date.now());
  offline=false; await flushAttempts();
  assert.equal(remoteAttempts.size,1);
  assert.equal(remoteAttempts.get(row.id).attempt.transcription,'hello');
  assert.equal(remoteAttempts.get(row.id).attempt.measurement.version,'transcript-edit-v2');
  assert.equal((await attempts.getAttemptHistory()).pendingCount,0);
});

test('both owner-scoped histories migrate once without deleting original or global data', async () => {
  login('A'); offline=true;
  const old=[{id:'old-word',ownerId:'A',type:'words',reference:'hi',savedAt:Date.now(),pronunciation:99}];
  disk.set(accountKey('practice_sessions','A'),JSON.stringify(old));
  disk.set(accountKey('therapy_sessions','A'),JSON.stringify([
    {id:'old-mouth',ownerId:'A',exerciseType:'mouth',exerciseName:'Mouth',date:new Date().toISOString(),completed:true,score:100},
    {id:'old-talk',ownerId:'A',exerciseType:'voice',exerciseName:"Let's Talk",date:new Date().toISOString(),completed:true,score:100},
    {id:'wrong',ownerId:'B',exerciseType:'voice',date:new Date().toISOString()},
  ]));
  disk.set('practice_sessions','[{"id":"unowned"}]');
  const first=await attempts.getAttemptHistory(); const again=await attempts.getAttemptHistory();
  assert.equal(first.attempts.length,3); assert.deepEqual(first.attempts,again.attempts);
  assert.equal(first.attempts.filter(a => a.activity==='practice').length,2);
  assert.ok(first.attempts.every(a => a.measurement.kind==='legacy_unversioned'));
  assert.equal(progress.transcriptAverage(first.attempts).value,null);
  assert.equal(JSON.parse(disk.get(accountKey('practice_sessions','A'))).length,1);
  assert.ok(disk.has('practice_sessions'));
});

test('sync does not block local saves and upload completion cannot acknowledge a newer deletion', async () => {
  login('A'); const gate=deferred(); const normalRpc=rpc; let first=true;
  rpc=async (name,args) => { if(name==='commit_practice_attempt' && first) { first=false; await gate.promise; } return normalRpc(name,args); };
  const one=attempt(); await attempts.savePracticeAttempt(one); await tick();
  await attempts.savePracticeAttempt(attempt()); // Completes while the first request is deliberately stalled.
  await attempts.deletePracticeAttempt(one.id);
  assert.equal((await attempts.getAttemptHistory()).attempts.length,1);
  gate.resolve(); await flushAttempts();
  assert.ok(remoteAttempts.get(one.id).deleted_at);
  assert.equal((await attempts.getAttemptHistory()).pendingCount,0);
});

test('confirmed remote attempts restore on another device and tombstones prevent resurrection', async () => {
  login('A'); const row=attempt(); await attempts.savePracticeAttempt(row); await flushAttempts();
  disk.delete(accountKey('practice_attempts_v1','A')); // Fresh device cache, same account/server.
  let history=await attempts.refreshPracticeAttempts();
  assert.equal(history.attempts[0].id,row.id);
  offline=true; await attempts.deletePracticeAttempt(row.id); await attempts.syncPracticeAttempts();
  history=await attempts.getAttemptHistory();
  assert.equal(history.attempts.length,0); assert.equal(history.pendingCount,1);
  offline=false; await flushAttempts();
  assert.ok(remoteAttempts.get(row.id).deleted_at);
  // A different device replaying the old create cannot restore a deleted server row.
  await rpc('commit_practice_attempt',{p_id:row.id,p_attempt:row,p_deleted_at:null});
  disk.delete(accountKey('practice_attempts_v1','A'));
  history=await attempts.refreshPracticeAttempts(); assert.equal(history.attempts.length,0);
});

test('outages retain cached practice and report stale history instead of zero activity', async () => {
  login('A'); const row=attempt(); await attempts.savePracticeAttempt(row); await flushAttempts();
  offline=true; const history=await attempts.refreshPracticeAttempts();
  assert.equal(history.attempts.length,1); assert.match(history.syncError,/could not be refreshed/);
});

test('server history paginates beyond the default API page', async () => {
  login('A');
  for(let i=0;i<1001;i++) { const row=attempt(); remoteAttempts.set(row.id,{id:row.id,user_id:'A',attempt:row,deleted_at:null}); }
  assert.equal((await attempts.refreshPracticeAttempts()).attempts.length,1001);
});

test('a delayed practice response cannot write into the next account cache', async () => {
  login('A'); const gate=deferred(); const normalRpc=rpc;
  rpc=async (name,args) => { await gate.promise; return normalRpc(name,args); };
  await attempts.savePracticeAttempt(attempt()); const syncing=attempts.syncPracticeAttempts();
  await tick(); login('B'); gate.resolve(); await assert.rejects(syncing,/Account changed/);
  assert.deepEqual((await attempts.getAttemptHistory()).attempts,[]);
});

test('progress never averages legacy, rating, communication or different score versions together', () => {
  const recent=attempt();
  const history=[recent,attempt('A',{createdAt:recent.createdAt-1,measurement:{...recent.measurement,value:60}}),
    attempt('A',{activity:'communication',measurement:{...recent.measurement,value:0}}),
    attempt('A',{measurement:{version:'legacy',kind:'legacy_unversioned',value:0}}),
    attempt('A',{createdAt:recent.createdAt-2,measurement:{version:'older-v1',kind:'transcript_match',value:0}})];
  assert.deepEqual(progress.transcriptAverage(history),{value:70,version:'transcript-edit-v2'});
});

test('streak counts distinct calendar days, including yesterday when today has no practice', () => {
  const today=new Date(2026,9,18,12).getTime();
  const previous=n => { const d=new Date(today); d.setDate(d.getDate()-n); return d.getTime(); };
  assert.equal(progress.practiceStreak([attempt('A',{createdAt:previous(1)}),attempt('A',{createdAt:previous(1)}),attempt('A',{createdAt:previous(2)})],today),2);
  assert.equal(progress.practiceStreak([attempt('A',{activity:'communication',createdAt:today})],today),0);
});

test('Home daily totals combine guided work and completed practice without inventing a task target',()=>{
  const {summarizeDailyProgress}=require('../services/daily-progress.service.ts');
  const now=new Date(2026,9,19,12).getTime(),yesterday=new Date(2026,9,18,12).getTime();
  const history={attempts:[attempt('A',{createdAt:now,durationSeconds:12}),
    attempt('A',{createdAt:now,durationSeconds:18}),
    attempt('A',{createdAt:now,completed:false,durationSeconds:200}),
    attempt('A',{createdAt:now,activity:'communication',durationSeconds:100}),
    attempt('A',{createdAt:yesterday,durationSeconds:300})],pendingCount:0,syncError:null,lastRefreshedAt:null};
  const guided=[{audience:'adult',createdAt:now,seconds:90},{audience:'adult',createdAt:yesterday,seconds:60},
    {audience:'child',createdAt:now,seconds:900}];
  const result=summarizeDailyProgress(history,{audience:'adult',minutes:5},guided,now);
  assert.equal(result.minutesPracticed,2);assert.equal(result.tasksDone,3);
  assert.equal(result.progressPercent,40);assert.equal(result.streakDays,2);
  assert.equal(result.avgScore,80);assert.equal('tasksGoal' in result,false);
  const changed=summarizeDailyProgress(history,{audience:'adult',minutes:10},guided,now);
  assert.equal(changed.minutesGoal,10);assert.equal(changed.progressPercent,20);
});
test('sub-minute practice stays visible and unscored guided-only activity has no transcript score',()=>{
  const {summarizeDailyProgress}=require('../services/daily-progress.service.ts');
  const now=Date.now(),base={pendingCount:0,syncError:null,lastRefreshedAt:null};
  const short=summarizeDailyProgress({...base,attempts:[attempt('A',{createdAt:now,durationSeconds:12})]},
    {audience:'adult',minutes:5},[],now);
  assert.equal(short.minutesPracticed,0.2);
  const guided=summarizeDailyProgress({...base,attempts:[]},{audience:'adult',minutes:5},
    [{audience:'adult',createdAt:now,seconds:30}],now);
  assert.equal(guided.tasksDone,1);assert.equal(guided.avgScore,null);assert.equal(guided.streakDays,1);
});

test('recording deletion retries after an upload committed without a recorded acknowledgement', async () => {
  login('A'); offline=true;
  const row=await recordings.saveSpeechRecording(input('A')); await recordings.syncRecordingOutbox();
  rows.set(row.id,{id:row.id,user_id:'A'}); // Server commit succeeded, but the device never received its acknowledgement.
  await assert.rejects(recordings.deleteSpeechRecording(row.id),/deletion failed/);
  const pending=await recordings.getSpeechRecording(row.id); assert.ok(pending.deletedAt);
  offline=false; await recordings.retryFailedUploads();
  assert.equal(await recordings.getSpeechRecording(row.id),null); assert.ok(deleted.length);
  assert.equal(rows.has(row.id),false);
});

test('scoring honours lifecycle cancellation instead of returning a result for a later screen', async () => {
  login('A');
  const scorer=require('../services/scoring.service.ts'); const originalFetch=global.fetch;
  const started=deferred(); const controller=new AbortController();
  global.fetch=async (_url,options) => { started.resolve(); return new Promise((_resolve,reject) => {
    if(options.signal.aborted) reject(new Error('aborted'));
    else options.signal.addEventListener('abort',() => reject(new Error('aborted')),{once:true});
  }); };
  try {
    const scoring=scorer.scoreAttempt('/test.m4a','hello','EN',controller.signal);
    await started.promise; controller.abort(); await assert.rejects(scoring,/cancelled/);
  } finally { global.fetch=originalFetch; }
});

test('archive budget includes retained audio and never evicts pending recordings to admit a new save', async () => {
  login('A'); offline=true;
  const row=await recordings.saveSpeechRecording(input('A')); await recordings.syncRecordingOutbox();
  archiveBytes=250*1024*1024;
  const before=archived.length;
  await assert.rejects(recordings.saveSpeechRecording(input('A')),/storage is full/);
  assert.equal(archived.length,before); assert.ok(await recordings.getSpeechRecording(row.id));
});

test('unscored failures remain visible without becoming zero scores or completed practice', async () => {
  login('A');
  await attempts.savePracticeAttempt(attempt('A',{completed:false,measurement:{version:'unscored-v1',kind:'unscored',value:null,fluencyMeasured:false}}));
  await flushAttempts();
  const daily=await require('../services/daily-progress.service.ts').getDailyProgress();
  assert.equal((await attempts.getAttemptHistory()).attempts.length,1);
  assert.equal(daily.avgScore,null); assert.equal(daily.tasksDone,0); assert.equal(daily.minutesPracticed,0);
});

test('audio metadata retry retains the scorer version and measurement fields', async () => {
  login('A'); offline=true;
  const row=await recordings.saveSpeechRecording({...input('A'),scoreVersion:'transcript-edit-v2',
    measurement:'experimental_transcript_match',transcriptAccuracy:80,fluencyMeasured:false});
  await recordings.syncRecordingOutbox(); offline=false; await recordings.retryFailedUploads();
  assert.equal(rows.get(row.id).score_version,'transcript-edit-v2');
  assert.equal(rows.get(row.id).transcript_accuracy,80); assert.equal(rows.get(row.id).fluency_measured,false);
});
