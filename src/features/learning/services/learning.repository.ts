import { accountStorage, serializeAccount } from '../../../../services/account-storage';
import { getSupabase } from '../../../../lib/supabase';
import { newRecordId } from '../../../../utils/identifiers';
import { learningClient } from './learning-client';
import { parseLearningProfile, parseParticipation, DEFAULT_LEARNING, type LearningProfile, type Participation } from '../model/learning';

type Management='self'|'caregiver_declared';
type ProfileRecord={owner_id:string;profile:LearningProfile;revision:number;management:Management;managed_acknowledged_at:string|null};
type Entry={id:string;row:Participation|null;deleted:boolean;dirty:boolean};
type State={version:2;profile:LearningProfile|null;revision:number;profileToken:string;pending:boolean;management:Management;acknowledged:boolean;
 entries:Entry[];conflict?:ProfileRecord;error?:string;failures:number;retryAt:number;lastSyncedAt?:number};
const KEY='learning_continuity_v2',CAPACITY=2000;
const listeners=new Set<()=>void>();
const flights=new Map<string,{generation:number;promise:Promise<void>}>();
export const subscribeLearning=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
type Storage=ReturnType<typeof accountStorage>;
const notify=()=>listeners.forEach(listener=>listener());
async function read(storage:Storage):Promise<State> {
 const saved=await storage.getItem(KEY);
 if(saved){const state:State=JSON.parse(saved);if(state.version!==2||!Array.isArray(state.entries))throw new Error('Learning history could not be read.');return state;}
 const [profileRaw,historyRaw]=await Promise.all([storage.getItem('learning_profile_v1'),storage.getItem('learning_participation_v1')]);
 const profile=profileRaw?parseLearningProfile(JSON.parse(profileRaw)):null;
 const rows=historyRaw?JSON.parse(historyRaw):[];if(!Array.isArray(rows))throw new Error('Learning history could not be read.');
 // Retain original owner-scoped sources for recovery. Unowned pre-auth data is
 // never imported. Existing child profiles need a fresh managed-use acknowledgement.
 const migrated:State={version:2,profile,revision:0,profileToken:newRecordId(),pending:!!profile,management:profile?.audience==='child'?'caregiver_declared':'self',acknowledged:false,
  entries:rows.map(value=>{const row=parseParticipation(value);return {id:row.id,row,deleted:false,dirty:true};}),failures:0,retryAt:0};
 await storage.setItem(KEY,JSON.stringify(migrated));return migrated;
}
async function write(storage:Storage,state:State){await storage.setItem(KEY,JSON.stringify(state));notify();}
async function local<T>(fn:(state:State,storage:Storage)=>Promise<T>|T):Promise<T>{const storage=accountStorage();return serializeAccount(storage.owner,async()=>fn(await read(storage),storage));}
export const loadLearningProfile=()=>local(state=>state.profile?parseLearningProfile(state.profile):{...DEFAULT_LEARNING});
/** Check account continuity before deciding whether setup is needed on a new install.
 * Existing local decisions remain usable offline and survive ordinary APK updates. */
export async function restoreLearningProfile() {
 const profile=await loadLearningProfile();
 if(profile.intake)return profile;
 let timer:ReturnType<typeof setTimeout>|undefined;
 try {
  await Promise.race([syncLearning(true),new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>reject(new Error('Setup restoration timed out. Please retry.')),15000);
  })]);
 }finally{if(timer)clearTimeout(timer);}
 const restored=await loadLearningProfile();
 if(restored.intake)return restored;
 const status=await getLearningSyncStatus();
 if(status.error||!status.lastSyncedAt)throw new Error('Saved setup could not be checked. Please retry when connected.');
 return restored;
}
export async function saveLearningProfile(profile:LearningProfile,options?:{management?:Management;acknowledged?:boolean}) {
 const parsed=parseLearningProfile(profile);
 await local(async(state,storage)=>{
  state.profile=parsed;state.management=options?.management??(parsed.audience==='child'?'caregiver_declared':'self');
  state.acknowledged=options?.acknowledged??state.acknowledged;state.pending=true;state.profileToken=newRecordId();state.retryAt=0;delete state.conflict;
  await write(storage,state);
 });
}
export const loadParticipation=()=>local(state=>state.entries.filter(e=>!e.deleted&&e.row).map(e=>parseParticipation(e.row)).sort((a,b)=>b.createdAt-a.createdAt));
export async function saveParticipation(value:Participation) {
 const row=parseParticipation(value);
 await local(async(state,storage)=>{
  if(state.entries.some(e=>e.id===row.id))return;
  if(state.entries.length>=CAPACITY)throw new Error('Activity history is full. Existing history is preserved.');
  if(!state.profile){state.profile={...DEFAULT_LEARNING,audience:row.audience,goal:row.goal};state.management=row.audience==='child'?'caregiver_declared':'self';state.pending=true;}
  state.entries.unshift({id:row.id,row,deleted:false,dirty:true});state.retryAt=0;await write(storage,state);
 });
}
export async function deleteParticipation(id:string) {
 await local(async(state,storage)=>{
  let entry=state.entries.find(e=>e.id===id);
  if(!entry){if(!/^[a-f0-9-]{36}$/i.test(id)||state.entries.length>=CAPACITY)throw new Error('Activity unavailable.');entry={id,row:null,deleted:true,dirty:true};state.entries.push(entry);}
  const legacy=await storage.getItem('learning_participation_v1');
  if(legacy){const rows=JSON.parse(legacy);if(!Array.isArray(rows))throw new Error('Legacy activity history could not be read.');await storage.setItem('learning_participation_v1',JSON.stringify(rows.filter(r=>r.id!==id)));}
  entry.deleted=true;entry.row=null;entry.dirty=true;state.retryAt=0;await write(storage,state);
 });
}
export const getLearningSyncStatus=()=>local(state=>({pending:state.entries.filter(e=>e.dirty).length+(state.pending?1:0),error:state.error??null,
 conflict:!!state.conflict,lastSyncedAt:state.lastSyncedAt??null,management:state.management,acknowledged:state.acknowledged,revision:state.revision}));
export async function resolveLearningConflict(choice:'device'|'cloud') {
 await local(async(state,storage)=>{
  if(!state.conflict)return;const remote=state.conflict;
  state.revision=remote.revision;
  if(choice==='cloud'){state.profile=parseLearningProfile(remote.profile);state.management=remote.management;state.acknowledged=!!remote.managed_acknowledged_at;state.pending=false;}
  else state.pending=true;
  state.profileToken=newRecordId();delete state.conflict;delete state.error;state.retryAt=0;await write(storage,state);
 });
}
function profileRecord(raw:ProfileRecord,owner:string):ProfileRecord {
 if(raw.owner_id!==owner||!Number.isSafeInteger(raw.revision)||raw.revision<1||!['self','caregiver_declared'].includes(raw.management))throw new Error('Invalid server profile.');
 return {...raw,profile:parseLearningProfile(raw.profile)};
}
/** Network runs outside the local write queue; UI saves never wait for inference
 * or cloud retries. Every merge captures the account and rechecks local intent. */
export function syncLearning(force=false):Promise<void> {
 const storage=accountStorage(),prior=flights.get(storage.owner);
 if(prior?.generation===storage.generation)return prior.promise;
 const promise=(async()=>{
  const client=getSupabase();if(!client)return;
  const snapshot=await local(state=>structuredCopy(state));storage.assertCurrent();
  if(!force&&snapshot.retryAt>Date.now())return;
  try {
   const {authorization}=await learningClient();storage.assertCurrent();
   const {data:remote,error:readError}=await client.from('learning_profiles').select('*').eq('owner_id',storage.owner).setHeader('Authorization',authorization).maybeSingle();storage.assertCurrent();
   if(readError)throw new Error('Cloud unavailable');
   if(remote){const record=profileRecord(remote as ProfileRecord,storage.owner);await local(async(state,s)=>{
    storage.assertCurrent();if(!state.pending){state.profile=record.profile;state.revision=record.revision;state.management=record.management;state.acknowledged=!!record.managed_acknowledged_at;await write(s,state);}
   });}
   let current=await local(state=>structuredCopy(state));storage.assertCurrent();
   if(current.pending&&!current.conflict&&current.profile){
    if(current.management==='caregiver_declared'&&!current.acknowledged)throw new Error('acknowledgement');
    const token=current.profileToken;
    const {data,error}=await client.rpc('commit_learning_profile',{p_profile:current.profile,p_expected_revision:current.revision,p_management:current.management,p_managed_ack:current.acknowledged}).setHeader('Authorization',authorization);storage.assertCurrent();
    if(error||!data)throw new Error('Cloud unavailable');
    const record=profileRecord(data.record,storage.owner);
    await local(async(state,s)=>{
     storage.assertCurrent();
     if(data.status==='conflict'){state.conflict=record;state.error='Your plan changed on another device. Choose which plan to keep.';}
     else if(data.status==='saved'){state.revision=record.revision;if(state.profileToken===token)state.pending=false;}
     else throw new Error('Invalid server result');
     await write(s,state);
    });
   }
   current=await local(state=>structuredCopy(state));storage.assertCurrent();
   if(!remote&&current.revision===0){
    // A confirmed empty account is a successful restore, not an unknown/offline one.
    await local(async(state,s)=>{state.failures=0;state.retryAt=0;state.lastSyncedAt=Date.now();delete state.error;await write(s,state);});
    return;
   }
   for(const entry of current.entries.filter(e=>e.dirty).slice(0,20)){
    storage.assertCurrent();
    const {data,error}=await client.rpc('commit_learning_participation',{p_id:entry.id,p_payload:entry.row,p_deleted:entry.deleted}).setHeader('Authorization',authorization);storage.assertCurrent();
    if(error||typeof data?.deleted!=='boolean')throw new Error('Cloud unavailable');
    await local(async(state,s)=>{
     storage.assertCurrent();const latest=state.entries.find(e=>e.id===entry.id);
     if(latest&&data.deleted){latest.row=null;latest.deleted=true;latest.dirty=false;}
     else if(latest&&latest.deleted===entry.deleted)latest.dirty=false;
     await write(s,state);
    });
   }
   const downloaded:Entry[]=[];
   for(let offset=0;;offset+=500){
    const {data,error}=await client.from('learning_participation').select('id,owner_id,payload,deleted').eq('owner_id',storage.owner).order('id',{ascending:true}).setHeader('Authorization',authorization).range(offset,offset+499);storage.assertCurrent();
    if(error)throw new Error('Cloud unavailable');
    for(const raw of data??[]){if(raw.owner_id!==storage.owner)throw new Error('Invalid owner');const row=raw.deleted?null:parseParticipation(raw.payload);if(row&&row.id!==raw.id)throw new Error('Invalid activity identity');downloaded.push({id:raw.id,row,deleted:raw.deleted,dirty:false});}
    if(downloaded.length>CAPACITY)throw new Error('capacity');if((data?.length??0)<500)break;
   }
   await local(async(state,s)=>{
    storage.assertCurrent();for(const entry of downloaded){const index=state.entries.findIndex(e=>e.id===entry.id);
     if(index<0){if(state.entries.length>=CAPACITY)throw new Error('capacity');state.entries.push(entry);}
     else if(state.entries[index].deleted&&!entry.deleted)state.entries[index].dirty=true; // Tombstones are monotonic even across stale reads.
     else if(entry.deleted||!state.entries[index].dirty)state.entries[index]=entry;
    }
    state.failures=0;state.retryAt=0;state.lastSyncedAt=Date.now();if(!state.conflict)delete state.error;await write(s,state);
   });
  }catch(error){
   storage.assertCurrent();await local(async(state,s)=>{storage.assertCurrent();state.failures++;state.retryAt=Date.now()+Math.min(900000,30000*2**Math.min(state.failures-1,5));
    state.error=error instanceof Error&&error.message==='acknowledgement'?'Confirm managed use in plan settings before syncing this learner.':error instanceof Error&&error.message==='capacity'?'Cloud history exceeds this device’s capacity. Local records are preserved.':'Cloud learning updates could not be completed. Local changes are preserved.';await write(s,state);});
  }
 })();
 flights.set(storage.owner,{generation:storage.generation,promise});
 void promise.finally(()=>{if(flights.get(storage.owner)?.promise===promise)flights.delete(storage.owner);}).catch(()=>undefined);
 return promise;
}
function structuredCopy<T>(value:T):T{return JSON.parse(JSON.stringify(value));}
