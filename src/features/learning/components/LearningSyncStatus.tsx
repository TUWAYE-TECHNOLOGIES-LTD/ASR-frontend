import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLang } from '../../../../contexts/LanguageContext';
import { LearningDetailsDialog } from './LearningDetailsDialog';
import { Action, Panel, ui } from './LearningUI';
import { getLearningSyncStatus, resolveLearningConflict, subscribeLearning, syncLearning } from '../services/learning.repository';
export function LearningSyncStatus({ compact = false }: { compact?: boolean }) {
 const {t}=useLang();
 const [details,setDetails]=useState(false);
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
 const controls=<>
  <Text accessibilityLiveRegion="polite" style={ui.body}>{busy?'Syncing your learning data…':error||status?.error?'Sync incomplete. Your local data is preserved.':status?.conflict?'Your plan changed on another device. Choose which plan to keep.':status?.pending?`${status.pending} local changes waiting to sync.`:feedback||(!status?'Checking sync status…':status.lastSyncedAt?'Learning data is up to date.':'Learning data is saved on this device. Cloud sync has not completed yet.')}</Text>
  {!!(error||status?.error)&&<Text accessibilityRole="alert" style={ui.small}>{error||status?.error}</Text>}
  {!!status?.lastSyncedAt&&<Text style={ui.small}>Last completed sync: {new Date(status.lastSyncedAt).toLocaleString()}</Text>}
  {status?.conflict?<><Action disabled={busy} label="Keep this device’s plan" onPress={()=>{void act('device');}}/><Action disabled={busy} secondary label="Use the cloud plan" onPress={()=>{void act('cloud');}}/></>:<Action secondary disabled={busy} label={busy?'Syncing…':'Sync now'} onPress={()=>{void act();}}/>}
 </>;
 if(!compact)return <Panel><Text style={ui.heading}>Learning continuity</Text>{controls}</Panel>;
 const hasIssue=!!(error||status?.error||status?.conflict);
 const label=t(hasIssue?'progress_sync_attention':status?.pending?'therapy_sync_pending':status?.lastSyncedAt?'progress_sync_current':status?'therapy_sync_device':'therapy_sync_loading');
 return <>
   <Pressable onPress={()=>setDetails(true)} accessibilityRole="button" style={compactStyles.row}>
     <MaterialCommunityIcons name={hasIssue?'cloud-alert-outline':'cloud-outline'} color={hasIssue?'#92400E':'#0369A1'} size={22}/>
     <View style={compactStyles.copy}>
       <Text style={compactStyles.title}>{t('progress_sync_title')}</Text>
       <Text style={ui.small} accessibilityLiveRegion="polite">{label}</Text>
     </View>
     <MaterialCommunityIcons name="chevron-right" color="#64748B" size={22}/>
   </Pressable>
   <LearningDetailsDialog visible={details} onClose={()=>setDetails(false)} title={t('progress_sync_title')}>
     {controls}
   </LearningDetailsDialog>
 </>;
}

const compactStyles=StyleSheet.create({
 row:{minHeight:58,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:9},
 copy:{flex:1},
 title:{fontSize:14,fontWeight:'700',color:'#0F172A'},
});
