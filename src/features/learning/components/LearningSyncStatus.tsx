import React, { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { Action, Panel, ui } from './LearningUI';
import { getLearningSyncStatus, resolveLearningConflict, subscribeLearning, syncLearning } from '../services/learning.repository';
export function LearningSyncStatus() {
 const [status,setStatus]=useState<Awaited<ReturnType<typeof getLearningSyncStatus>>|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [feedback,setFeedback]=useState('');
 const mounted=useRef(false);
 useEffect(()=>{mounted.current=true;const load=()=>{void getLearningSyncStatus().then(value=>{if(mounted.current){setStatus(value);setError('');}}).catch(()=>{if(mounted.current)setError('Learning sync status could not be read.');});};load();const unsubscribe=subscribeLearning(load);return ()=>{mounted.current=false;unsubscribe();};},[]);
 const act=async(choice?:'device'|'cloud')=>{
  if(busy)return;setBusy(true);setError('');setFeedback('');
  try{
   const before=await getLearningSyncStatus();
   if(choice)await resolveLearningConflict(choice);
   await syncLearning(true);
   // The repository records network failures in status rather than throwing.
   // A resolved promise alone must never be displayed as successful sync.
   const latest=await getLearningSyncStatus();
   if(!mounted.current)return;
   setStatus(latest);
   if(!latest.error&&!latest.conflict&&!latest.pending){
    setFeedback(latest.lastSyncedAt&&latest.lastSyncedAt!==before.lastSyncedAt
     ?'Synced successfully. Your learning data is up to date.'
     :'Sync has not completed. Save your learning plan and retry.');
   }
  }catch{if(mounted.current)setError('Sync could not finish. Local data is preserved.');}
  finally{if(mounted.current)setBusy(false);}
 };
 return <Panel><Text style={ui.heading}>Learning continuity</Text>
  <Text accessibilityLiveRegion="polite" style={ui.body}>{busy?'Syncing your learning data…':error||status?.error?'Sync incomplete. Your local data is preserved.':status?.conflict?'Your plan changed on another device. Choose which plan to keep.':status?.pending?`${status.pending} local changes waiting to sync.`:feedback||(!status?'Checking sync status…':status.lastSyncedAt?'Learning data is up to date.':'Learning data is saved on this device. Cloud sync has not completed yet.')}</Text>
  {!!(error||status?.error)&&<Text accessibilityRole="alert" style={ui.small}>{error||status?.error}</Text>}
  {!!status?.lastSyncedAt&&<Text style={ui.small}>Last completed sync: {new Date(status.lastSyncedAt).toLocaleString()}</Text>}
  {status?.conflict?<><Action disabled={busy} label="Keep this device’s plan" onPress={()=>{void act('device');}}/><Action disabled={busy} secondary label="Use the cloud plan" onPress={()=>{void act('cloud');}}/></>:<Action secondary disabled={busy} label={busy?'Syncing…':'Sync now'} onPress={()=>{void act();}}/>}
 </Panel>;
}
