/* Real cache/recording/transport code; replace only native I/O and networking. */
const {test,beforeEach,after}=require('node:test');
const assert=require('node:assert/strict');
const {Buffer}=require('node:buffer');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
}).outputText,f);
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const {AudioCache}=require('../services/audio-cache.ts');
const {RecordingLifecycle}=require('../services/recording-lifecycle.ts');
const diagnostics=require('../services/speech-diagnostics.ts');
function fixture(extra={}){
  const files=new Map(),removed=[];let rows=[],now=100,calls=0;
  const cache=new AudioCache({maxBytes:10,maxEntries:2,ttlMs:100,assertCurrent:()=>{},
    read:async()=>structuredClone(rows),write:async data=>{rows=structuredClone(data);},
    size:async uri=>files.get(uri)??0,remove:async uri=>{removed.push(uri);files.delete(uri);},now:()=>now,...extra});
  return {cache,files,removed,get rows(){return rows;},get calls(){return calls;},setNow:value=>{now=value;},
    generate:async()=>{const uri=`/audio/${++calls}`;files.set(uri,4);return {uri,visemes:[]};}};
}
test('cache joins identical concurrent work and reuses the result',async()=>{
  const f=fixture();const [a,b]=await Promise.all([f.cache.get('a',f.generate),f.cache.get('a',f.generate)]);
  assert.equal(a.uri,b.uri);await f.cache.get('a',f.generate);assert.equal(f.calls,1);
});
test('all callers await shared hydration; a hydration failure can retry',async()=>{
  const gate=deferred();let reads=0;
  const f=fixture({read:async()=>{reads++;await gate.promise;return [];}});
  const a=f.cache.get('a',f.generate),b=f.cache.get('b',f.generate);await tick();assert.equal(reads,1);assert.equal(f.calls,0);
  gate.resolve();await Promise.all([a,b]);
  let fail=true;const other=fixture({read:async()=>{if(fail)throw new Error('disk');return [];}});
  await assert.rejects(other.cache.get('a',other.generate));fail=false;await other.cache.get('a',other.generate);
});
test('failed generation is removed so manual retry works',async()=>{
  const f=fixture();await assert.rejects(f.cache.get('a',async()=>{throw new Error('offline');}));
  await f.cache.get('a',f.generate);assert.equal(f.calls,1);
});
test('LRU, count, byte and expiry limits remove files; OS-deleted files regenerate',async()=>{
  const f=fixture();await f.cache.get('a',f.generate);f.setNow(101);await f.cache.get('b',f.generate);
  f.setNow(102);await f.cache.get('a',f.generate);f.setNow(103);await f.cache.get('c',f.generate);
  assert.equal(f.rows.length,2);assert.ok(f.removed.includes('/audio/2'));
  assert.ok(f.rows.reduce((sum,r)=>sum+r.bytes,0)<=10);
  f.files.clear();await f.cache.get('a',f.generate);f.setNow(500);await f.cache.get('a',f.generate);assert.equal(f.calls,5);
});
test('synthesis concurrency stays at two',async()=>{
  const f=fixture(),gates=[deferred(),deferred(),deferred()];let calls=0,active=0,max=0;
  const generate=async()=>{const i=calls++;active++;max=Math.max(max,active);await gates[i].promise;active--;return f.generate();};
  const promises=['a','b','c'].map(key=>f.cache.get(key,generate));await tick();assert.equal(calls,2);
  gates[0].resolve();await tick();assert.equal(calls,3);gates[1].resolve();gates[2].resolve();await Promise.all(promises);assert.equal(max,2);
});
test('cancelling one subscriber keeps shared work for the other; cancelling the last aborts it',async()=>{
  const f=fixture(),gate=deferred();let signal;
  const generate=async s=>{signal=s;await gate.promise;return f.generate();};
  const ac=new AbortController(),bc=new AbortController();
  const a=f.cache.get('a',generate,ac.signal),b=f.cache.get('a',generate,bc.signal);await tick();
  ac.abort();await assert.rejects(a,/cancelled/);assert.equal(signal.aborted,false);
  bc.abort();await assert.rejects(b,/cancelled/);assert.equal(signal.aborted,true);gate.resolve();await tick();assert.equal(f.files.size,0);
});
test('disposal rejects a late result and removes its generated file',async()=>{
  const f=fixture(),gate=deferred();const result=f.cache.get('a',async()=>{await gate.promise;return f.generate();});
  await tick();f.cache.dispose();gate.resolve();await assert.rejects(result,/cancelled/);assert.equal(f.files.size,0);
});
function recording(limit=29000){
  let starts=0,stops=0;const state=[];
  const adapter={prepare:async()=>{},record:seconds=>{starts++;assert.equal(seconds,limit/1000);},
    stop:async()=>{stops++;return '/clip';},changed:(...args)=>state.push(args),failed:()=>state.push(['error'])};
  return {session:new RecordingLifecycle(adapter,limit),adapter,state,get starts(){return starts;},get stops(){return stops;}};
}
test('double start/stop perform one native operation each',async()=>{
  const f=recording();await Promise.all([f.session.start(),f.session.start()]);
  assert.deepEqual(await Promise.all([f.session.stop(),f.session.stop()]),['/clip','/clip']);assert.equal(f.starts,1);assert.equal(f.stops,1);
});
test('stop during permission preparation prevents later microphone activation',async()=>{
  const f=recording(),gate=deferred();f.adapter.prepare=()=>gate.promise;
  const start=f.session.start();await tick();const stop=f.session.stop('discard');gate.resolve();await Promise.all([start,stop]);assert.equal(f.starts,0);
});
test('automatic duration limit finalizes one reviewable clip',async()=>{
  const f=recording(10),done=deferred();f.adapter.changed=(...args)=>{f.state.push(args);if(args[2]==='limit')done.resolve();};
  await f.session.start();await done.promise;assert.equal(f.stops,1);assert.deepEqual(f.state.at(-1),[false,'/clip','limit']);
});
test('interruption/disposal do not publish partial audio; failed stop never returns stale audio',async()=>{
  const f=recording();await f.session.start();await f.session.stop('interrupted');assert.deepEqual(f.state.at(-1),[false,null,'interrupted']);
  await f.session.start();f.session.dispose();await tick();assert.equal(f.state.filter(r=>r[1]).length,0);
  const bad=recording();bad.adapter.stop=async()=>{throw new Error('native');};await bad.session.start();await assert.rejects(bad.session.stop(),/native/);assert.equal(bad.state.at(-1)[1],null);
});
test('diagnostics keep only 100 metadata events without speech/URL/account fields',()=>{
  diagnostics.clearSpeechDiagnostics();for(let i=0;i<110;i++)diagnostics.measureSpeech('tts')('ok');
  const data=diagnostics.getSpeechDiagnostics();assert.equal(data.length,100);
  assert.deepEqual(Object.keys(data[0]).sort(),['elapsedMs','feature','outcome','recordedAt','requestId']);
});

// Native adapter integration checks for real TTS transport and playback.
const files=new Map(),dirs=new Set(),disk=new Map(),played=[],spoken=[],audioEvents=[];
let owner='A',generation=0,requests=0,voices=[],readWait=null,tokenWait=null,authWait=null,recorderHarness;
const norm=uri=>uri.replace(/\/$/,'');
const nativeFs={cacheDirectory:'/cache/',documentDirectory:'/documents/',EncodingType:{Base64:'base64'},
  async getInfoAsync(uri){const file=files.get(uri);return file?{exists:true,isDirectory:false,size:file.length,modificationTime:Date.now()/1000}:dirs.has(norm(uri))?{exists:true,isDirectory:true,size:0}:{exists:false};},
  async makeDirectoryAsync(uri){let p=norm(uri);while(p){dirs.add(p);p=p.slice(0,p.lastIndexOf('/'));}},
  async writeAsStringAsync(uri,data){files.set(uri,Buffer.from(data,'base64'));},async deleteAsync(uri){files.delete(uri);},
  async readAsStringAsync(uri){if(readWait)await readWait(uri);return files.get(uri)?.toString('base64')??'';},
  async readDirectoryAsync(uri){const prefix=norm(uri)+'/';return [...new Set([...dirs,...files.keys()].filter(p=>p.startsWith(prefix)).map(p=>p.slice(prefix.length).split('/')[0]).filter(Boolean))];}};
const originalLoad=Module._load;
Module._load=function(request,parent,isMain){
  if(parent?.filename.endsWith('useAudioRecorder.ts')){
    if(request==='react')return {useCallback:fn=>fn,useRef:value=>({current:value}),useState:value=>[value,()=>{}],useEffect:fn=>recorderHarness.effects.push(fn)};
    if(request==='expo-router')return {useFocusEffect:fn=>recorderHarness.effects.push(fn)};
    if(request==='react-native')return {AppState:recorderHarness.appState};
    if(request==='expo-audio')return {IOSOutputFormat:{MPEG4AAC:'aac'},AudioQuality:{MEDIUM:1},setAudioModeAsync:async()=>{},
      useAudioRecorder:()=>recorderHarness.native,AudioModule:{
        requestRecordingPermissionsAsync:()=>{recorderHarness.permissionCalls++;return recorderHarness.permission.promise;},
        getRecordingPermissionsAsync:async()=>({granted:recorderHarness.granted}),
      }};
  }
  if(request==='@react-native-async-storage/async-storage')return {getItem:async key=>disk.get(key)??null,setItem:async(key,value)=>{disk.set(key,value);}};
  if(request.endsWith('/account-storage'))return {captureAccount:()=>{const id=owner,gen=generation;return {owner:id,generation:gen,assertCurrent(){if(id!==owner||gen!==generation)throw new Error('Account changed');}};},
    accountStorage:()=>{const id=owner;return {getItem:async key=>disk.get(id+key)??null,setItem:async(key,value)=>{disk.set(id+key,value);}};}};
  if(request.endsWith('/backend-auth'))return {backendAuthHeaders:async()=>{if(authWait)await authWait;return {Authorization:'Bearer fake'};},getBackendAccessToken:async()=>{if(tokenWait)await tokenWait;return 'fake';}};
  if(request.endsWith('/constants/config'))return {TTS_POST_URL:'https://test.invalid/tts',ENDPOINTS:{translate:'https://test.invalid/translate'}};
  if(request.endsWith('/store/language.store'))return {languageStore:{getState:()=>({language:'en'})}};
  if(request==='expo-file-system/legacy')return nativeFs;
  if(request==='expo-audio')return {setAudioModeAsync:async()=>{},createAudioPlayer:({uri})=>({play(){played.push(uri);},pause(){},release(){},addListener(event,callback){audioEvents.push(callback);return {remove(){}};}})};
  if(request==='expo-speech')return {getAvailableVoicesAsync:async()=>voices,speak:(text,options)=>spoken.push({text,options}),stop:async()=>{}};
  return originalLoad.call(this,request,parent,isMain);
};
const transport=require('../services/tts.service.ts'),playback=require('../utils/tts.ts'),translation=require('../services/translation.service.ts');
const originalFetch=global.fetch;
const originalWebSocket=global.WebSocket;
beforeEach(()=>{
  playback.stopSpeech();transport.cancelPendingSpeech();files.clear();dirs.clear();disk.clear();played.length=0;spoken.length=0;audioEvents.length=0;
  owner='A';generation++;requests=0;voices=[];readWait=null;tokenWait=null;authWait=null;
  global.fetch=async()=>{requests++;return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>({audio_base64:'YWFhYQ==',visemes:[]})};};
});
after(()=>{playback.stopSpeech();transport.cancelPendingSpeech();global.fetch=originalFetch;global.WebSocket=originalWebSocket;Module._load=originalLoad;});
test('transport cache separates case, language and scope and regenerates missing files',async()=>{
  const first=await transport.synthesizeSpeech('Hello','en');await transport.synthesizeSpeech('Hello','en');assert.equal(requests,1);
  await transport.synthesizeSpeech('hello','en');await transport.synthesizeSpeech('Hello','lug');await transport.synthesizeSpeech('Hello','en',{scope:'exercise'});assert.equal(requests,4);
  files.delete(first.uri);await transport.synthesizeSpeech('Hello','en');assert.equal(requests,5);
});
test('another account cannot reuse prior account audio',async()=>{
  const a=await transport.synthesizeSpeech('private','en');owner='B';generation++;
  const b=await transport.synthesizeSpeech('private','en');assert.notEqual(a.uri,b.uri);assert.equal(requests,2);
});
test('stopping pending playback prevents late audio and device fallback',async()=>{
  const gate=deferred(),started=deferred();global.fetch=async()=>{started.resolve();await gate.promise;return {ok:true,headers:{get:()=> 'application/json'},json:async()=>({audio_base64:'YWFhYQ=='})};};
  const speaking=playback.speakText('private pending phrase','en');await started.promise;playback.stopSpeech();gate.resolve();await speaking;
  assert.equal(played.length,0);assert.equal(spoken.length,0);
});
test('disabled translation and prefetch issue no network requests',async()=>{
  playback.prefetchBatch(['one','two','three'],'en');await tick();assert.equal(requests,0);
  await assert.rejects(translation.translateText('private','en','lug'),/unavailable/);assert.equal(requests,0);
});
test('Luganda preserves the model error instead of using a device voice',async()=>{
  voices=[{identifier:'sw',language:'sw-KE'}];global.fetch=async()=>{throw new Error('offline');};let failure;
  await playback.speakText('webale','lug',{onError:e=>{failure=e;}});assert.equal(spoken.length,0);assert.match(failure.message,/offline/);
});
test('English never substitutes a generic installed voice when synthesis fails',async()=>{
  voices=[{identifier:'en',language:'en-US'}];global.fetch=async()=>{throw new Error('offline');};
  let failure;await playback.speakText('hello','en',{onError:e=>{failure=e;}});
  assert.equal(spoken.length,0);assert.equal(played.length,0);assert.match(failure.message,/offline/);
});
test('all three languages and explicit phonemes use model requests',async()=>{
  const languages=[];
  global.fetch=async(url,options)=>{languages.push(JSON.parse(options.body).language);return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>({audio_base64:'YWFhYQ=='})};};
  for(const language of ['en','lug','sw'])await playback.speakText('test phrase',language);
  await playback.speakText('/a/','en',{isPhoneme:true});
  assert.deepEqual(languages,['en','lug','sw','en']);assert.equal(spoken.length,0);
});
test('a Modal service failure in every language stays visible and never invokes installed voices',async()=>{
  voices=[{identifier:'en',language:'en-US'},{identifier:'lg',language:'lg-UG'},{identifier:'sw',language:'sw-KE'}];
  const languages=[];
  global.fetch=async(url,options)=>{languages.push(JSON.parse(options.body).language);return {ok:false,status:503};};
  for(const language of ['en','lug','sw']){
    let failure;await playback.speakText('model unavailable',language,{onError:error=>{failure=error;}});
    assert.match(failure.message,/temporarily unavailable/);
  }
  assert.deepEqual(languages,['en','lug','sw']);assert.equal(spoken.length,0);assert.equal(played.length,0);
});
test('short vocabulary words use synthesis unless explicitly marked as phonemes',async()=>{
  await playback.speakText('go','en');assert.equal(requests,1);assert.equal(played.length,1);
});
test('an explicitly downloaded phrase plays through shared playback without network inference',async()=>{
  global.fetch=async()=>{throw new Error('network must not be used');};
  await playback.speakText('Please help me.','en',{localUri:'/documents/essential_english_v1/A/help.wav'});
  assert.deepEqual(played,['/documents/essential_english_v1/A/help.wav']);assert.equal(spoken.length,0);assert.equal(requests,0);
});
test('public core playback accepts only fixed public pack paths and issues no inference request',async()=>{
  const uri='/documents/public_core_english_v1/help-aaaaaaaa-aaaa-4aaa-8aaa-000000000001.wav';
  global.fetch=async()=>{throw new Error('network must not be used');};
  await playback.playPublicCoreAudio(uri);assert.deepEqual(played,[uri]);assert.equal(requests,0);
  await assert.rejects(playback.playPublicCoreAudio('/documents/essential_english_v1/A/private.wav'));
  await assert.rejects(playback.playPublicCoreAudio('/documents/public_core_english_v1/../private.wav'));
});

test('example playback reports native playing and completion separately from loading',async()=>{
  let started=0,playing=0,done=0;
  await playback.speakText('example','en',{onStart:()=>started++,onPlaying:()=>playing++,onDone:()=>done++});
  assert.equal(started,1);assert.equal(playing,0);assert.equal(done,0);
  const event=audioEvents.at(-1);event({playing:true});assert.equal(playing,1);
  event({didJustFinish:true});assert.equal(done,1);
  playback.stopSpeech();assert.equal(done,1);
});
test('offline public playback reports completion and ignores late playing after stop',async()=>{
  let playing=0,done=0;
  await playback.playPublicCoreAudio('/documents/public_core_english_v1/help-aaaaaaaa-aaaa-4aaa-8aaa-000000000001.wav',{
    onPlaying:()=>playing++,onDone:()=>done++,
  });
  const event=audioEvents.at(-1);event({playing:true});assert.equal(playing,1);
  playback.stopSpeech();assert.equal(done,1);
  event({playing:true});assert.equal(playing,1);assert.equal(done,1);
});

function mountRecorder(){
  const h={permission:deferred(),permissionCalls:0,granted:true,effects:[],cleanups:[],listeners:[],prepares:0,records:0};
  h.appState={currentState:'active',addEventListener(event,callback){h.listeners.push(callback);return {remove(){}};}};
  h.native={isRecording:false,uri:'/recording.m4a',async prepareToRecordAsync(){h.prepares++;},record(){h.records++;this.isRecording=true;},async stop(){this.isRecording=false;}};
  recorderHarness=h;
  h.hook=require('../hooks/useAudioRecorder.ts').useAudioRecorder();
  h.cleanups=h.effects.map(effect=>effect());
  h.cleanup=async()=>{h.cleanups.forEach(cleanup=>cleanup?.());await tick();};
  return h;
}
test('microphone permission background event does not cancel recording before preparation begins',async()=>{
  const h=mountRecorder();
  try{
    const starting=h.hook.startRecording();
    h.appState.currentState='background';h.listeners.forEach(listener=>listener('background'));await tick();
    assert.equal(h.prepares,0);
    h.appState.currentState='active';h.listeners.forEach(listener=>listener('active'));h.permission.resolve({granted:true});
    await starting;assert.equal(h.permissionCalls,1);assert.equal(h.prepares,1);assert.equal(h.records,1);
  }finally{await h.cleanup();}
});
test('denied permission and leaving the recorder during the dialog never start native recording',async()=>{
  const denied=mountRecorder();
  try{const starting=denied.hook.startRecording();denied.permission.resolve({granted:false});await assert.rejects(starting,/permission/);assert.equal(denied.records,0);}finally{await denied.cleanup();}
  const left=mountRecorder();
  const starting=left.hook.startRecording();await left.cleanup();left.permission.resolve({granted:true});
  await assert.rejects(starting,/Return to this screen/);assert.equal(left.records,0);
});

const {RealtimeTranscriptionSession}=require('../services/realtime-transcription.service.ts');
function fakeSocket(){
  const sockets=[];
  class Socket {
    static OPEN=1;
    constructor(){this.readyState=1;this.messages=[];sockets.push(this);queueMicrotask(()=>this.onopen?.());}
    send(raw){const message=JSON.parse(raw);this.messages.push(message);if(message.type==='start')queueMicrotask(()=>this.onmessage?.({data:'{"type":"ack"}'}));}
    close(){this.readyState=3;queueMicrotask(()=>this.onclose?.());}
  }
  global.WebSocket=Socket;
  return sockets;
}
test('realtime serializes file reads/chunks before sending final stop',async()=>{
  const sockets=fakeSocket(),gate=deferred();files.set('/a',Buffer.alloc(1000,1));files.set('/b',Buffer.alloc(1000,2));
  readWait=async uri=>{if(uri==='/a')await gate.promise;};
  const session=new RealtimeTranscriptionSession('en');await session.connect();
  const a=session.sendAudioChunk('/a'),b=session.sendAudioChunk('/b'),ending=session.finish();
  await tick();assert.deepEqual(sockets[0].messages.map(m=>m.type),['start']);
  gate.resolve();await Promise.all([a,b,ending]);
  assert.deepEqual(sockets[0].messages.map(m=>m.type),['start','chunk','chunk','stop']);
  assert.deepEqual(sockets[0].messages.filter(m=>m.type==='chunk').map(m=>m.sequence),[1,2]);session.close();await tick();
});
test('closing while authentication waits prevents a late socket connection',async()=>{
  const sockets=fakeSocket(),gate=deferred();tokenWait=gate.promise;
  const session=new RealtimeTranscriptionSession('en'),connecting=session.connect();await tick();session.close();gate.resolve();
  await assert.rejects(connecting,/cancelled/);assert.equal(sockets.length,0);
});
test('an account switch while reading a realtime chunk cannot send that chunk',async()=>{
  const sockets=fakeSocket(),gate=deferred();files.set('/a',Buffer.alloc(1000));readWait=()=>gate.promise;
  const session=new RealtimeTranscriptionSession('en');await session.connect();const sending=session.sendAudioChunk('/a');
  await tick();owner='B';generation++;gate.resolve();await assert.rejects(sending,/Account changed/);
  assert.equal(sockets[0].messages.filter(m=>m.type==='chunk').length,0);session.close();await tick();
});
test('voice-policy version change invalidates synthesized audio reuse',async()=>{
  const policy=require('../services/speech-policy.ts').SPEECH_POLICY;
  const old=policy.voiceVersion;
  try {await transport.synthesizeSpeech('hello','en');policy.voiceVersion='new-voice';await transport.synthesizeSpeech('hello','en');assert.equal(requests,2);}
  finally {policy.voiceVersion=old;}
});
test('TTS account switch during authentication prevents sending old text under the new login',async()=>{
  const gate=deferred();authWait=gate.promise;
  const speaking=transport.synthesizeSpeech('private A message','en');await tick();owner='B';generation++;gate.resolve();
  await assert.rejects(speaking,/Account changed/);assert.equal(requests,0);
});
test('enabled translation cancellation rejects a late response instead of returning stale text',async()=>{
  const policy=require('../services/speech-policy.ts').SPEECH_POLICY;policy.translationEnabled=true;
  const started=deferred(),data=deferred();const controller=new AbortController();let signal;
  global.fetch=async(_url,options)=>{signal=options.signal;started.resolve();return {ok:true,json:()=>data.promise};};
  try {
    const translating=translation.translateText('private','en','lug',controller.signal);await started.promise;controller.abort();data.resolve({translation:'stale'});
    await assert.rejects(translating,/cancelled/);assert.equal(signal.aborted,true);
  } finally {policy.translationEnabled=false;}
});
test('corrupt disposable cache metadata recovers and overlong text is rejected without inference',async()=>{
  disk.set('Atts-cache-v2','invalid-json');await transport.synthesizeSpeech('hello','en');assert.equal(requests,1);
  await assert.rejects(transport.synthesizeSpeech('a'.repeat(501),'en'),/500/);assert.equal(requests,1);
});
test('the waiting synthesis queue is bounded as well as active concurrency',async()=>{
  const f=fixture(),gate=deferred();
  const all=Promise.allSettled(Array.from({length:9},(_,i)=>f.cache.get(String(i),async()=>{await gate.promise;return f.generate();})));
  await tick();gate.resolve();const results=await all;
  assert.equal(results.filter(r=>r.status==='rejected').length,1);assert.match(results.find(r=>r.status==='rejected').reason.message,/queue is busy/);
});
