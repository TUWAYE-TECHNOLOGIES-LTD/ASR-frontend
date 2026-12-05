import React, { useEffect, useState } from 'react';
import { Alert, Share, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { captureAccount } from '../../../../services/account-storage';
import { Action, Loading, Page, Panel, ui } from '../components/LearningUI';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
import { deleteParticipation, loadLearningProfile, loadParticipation, subscribeLearning } from '../services/learning.repository';
import { ACTIVITIES, type LearningProfile, type Participation } from '../model/learning';
export default function LearningDataScreen() {
 const focused=useIsFocused(),router=useRouter();
 const [data,setData]=useState<{profile:LearningProfile;rows:Participation[]}|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(0),[revision,setRevision]=useState(0),[notice,setNotice]=useState('');
 useEffect(()=>{
  if(!focused)return;let active=true,ticket=0;const owner=captureAccount();
  const load=()=>{const request=++ticket;void Promise.all([loadLearningProfile(),loadParticipation()]).then(([profile,rows])=>{owner.assertCurrent();if(active&&request===ticket){setData({profile,rows});setError('');}}).catch(()=>{if(active&&request===ticket)setError('Local learning data could not be read.');});};
  load();const unsubscribe=subscribeLearning(load);return ()=>{active=false;unsubscribe();};
 },[focused,revision]);
 if(error||!data)return <Loading error={error} retry={()=>setRevision(n=>n+1)}/>;
 const lastPage=Math.max(0,Math.ceil(data.rows.length/50)-1),currentPage=Math.min(page,lastPage),rows=data.rows.slice(currentPage*50,currentPage*50+50);
 const exportPage=async()=>{
  if(busy)return;const owner=captureAccount();setBusy(true);setNotice('');
  try {const latest=await loadParticipation();owner.assertCurrent();const ids=new Set(rows.map(r=>r.id));await Share.share({title:'Tuwaye guided participation',message:JSON.stringify({version:1,profile:data.profile,participation:latest.filter(r=>ids.has(r.id)),scope:'selected local page; excludes recordings and therapist feedback'},null,2)});}
  catch{setNotice('Export could not be opened. Please retry.');}finally{setBusy(false);}
 };
 const remove=(id:string)=>Alert.alert('Delete guided activity?','This removes the local activity now and queues removal of its cloud participation and feedback. Separate speech recordings are not deleted.',[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>{void(async()=>{if(busy)return;setBusy(true);try{await deleteParticipation(id);setNotice('Deletion saved locally. Check sync status for cloud confirmation.');}catch{setNotice('Deletion could not be saved. Please retry.');}finally{setBusy(false);}})();}}]);
 return <Page title="Your learning data" subtitle="Local access works while cloud services are unavailable. Manage only the learner represented by this account.">
  <LearningSyncStatus/>
  <Panel><Text style={ui.heading}>{data.rows.length} local guided activities</Text><Text style={ui.body}>Exports include preferences and this page of up to 50 activities. Export each page for the full local guided history. Recordings, clinical records and therapist feedback are not included.</Text>
   <Text style={ui.small}>Choose a private export destination. A minimal deletion marker is kept to prevent old retries restoring deleted content.</Text>
   <Action secondary disabled={busy} label="Export this page" onPress={()=>{void exportPage();}}/>
  </Panel>
  {!!notice&&<Text accessibilityRole="alert" style={ui.body}>{notice}</Text>}
  {!rows.length&&<Text style={ui.body}>No local guided activities to display.</Text>}
  {rows.map(row=><Panel key={row.id}><Text style={ui.heading}>{ACTIVITIES.find(a=>a.id===row.activityId)?.title??'Guided activity'}</Text><Text style={ui.small}>{new Date(row.createdAt).toLocaleDateString()} • {row.stepsTried} steps explored</Text>
   <Action secondary disabled={busy} label="Delete guided activity and its cloud feedback" onPress={()=>remove(row.id)}/>
  </Panel>)}
  <Text style={ui.small}>Page {currentPage+1} of {lastPage+1}</Text>
  <Action secondary disabled={currentPage===0} label="Previous page" onPress={()=>setPage(n=>Math.max(0,n-1))}/>
  <Action secondary disabled={currentPage===lastPage} label="Next page" onPress={()=>setPage(n=>n+1)}/>
  <Action secondary label="Manage communication downloads" onPress={()=>router.push('/(app)/communication-download')}/>
  <Action label="Back to Today" onPress={()=>router.replace('/(app)/home')}/>
 </Page>;
}
