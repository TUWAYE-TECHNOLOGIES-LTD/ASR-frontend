import React, { useEffect, useRef, useState } from 'react';
import { Alert, Switch, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { Action, Loading, Page, ui } from '../components/LearningUI';
import { DashboardPage, DashboardPanel as Panel, SectionHeading } from '../components/DashboardPage';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
import { loadGuidedCare, setGuidedSharing, completeGuidedAssignment, type GuidedCare } from '../services/care.service';
import { deleteParticipation, syncLearning } from '../services/learning.repository';
import { ACTIVITIES } from '../model/learning';
import { captureAccount } from '../../../../services/account-storage';
import { useLearning } from '../hooks/useLearning';
export default function LearningCareScreen() {
 const router=useRouter(),{profile}=useLearning();
 const [care,setCare]=useState<GuidedCare|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[accepted,setAccepted]=useState(false),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0);
 const alive=useRef(false);
 const focused=useIsFocused();
 useEffect(()=>{
  if(!focused)return;let current=true;
  alive.current=true;setCare(null);void loadGuidedCare().then(value=>{if(current){setCare(value);setError('');}}).catch(()=>{if(current)setError('Care updates could not be loaded. Your local history and communication remain available.');});
  return ()=>{current=false;alive.current=false;};
 },[revision,focused] );
 const run=async(operation:()=>Promise<unknown>,success:string)=>{
  if(busy)return;const account=captureAccount();setBusy(true);setNotice('');
  try{await operation();account.assertCurrent();if(alive.current){setNotice(success);setRevision(n=>n+1);}}
  catch{if(alive.current)setNotice('The change could not be confirmed. Check your connection and retry.');}
  finally{if(alive.current)setBusy(false);}
 };
 if(error)return <Page title="Care is unavailable"><Text style={ui.body}>{error}</Text><Action label="Retry" onPress={()=>setRevision(n=>n+1)}/><Action secondary label="Manage local learning data" onPress={()=>router.push('/(app)/learning-data')}/><Action secondary label="Back to Today" onPress={()=>router.replace('/(app)/home')}/></Page>;
 if(!care)return <Loading retry={()=>setRevision(n=>n+1)}/>;
 return <DashboardPage title="Care & learning" icon="hand-heart-outline" eyebrow="YOUR SUPPORT NETWORK" headline="Support for your journey." description="One learner per account. Manage guided practice sharing and review your therapist’s notes." badges={[care.sharing?'Guided sharing enabled':'Guided sharing off',`${care.assignments.filter(task=>!task.completed_at).length} open assignments`]}>
  <Panel><SectionHeading icon="account-outline" title={profile?.audience==='child'?'Managed child experience':'Adult learner experience'}/><Text style={ui.body}>The signed-in account manages this learner. A caregiver declaration is an acknowledgement, not verification of legal guardianship. Separate learners must not share this account’s history.</Text>
   <Action secondary label="Plan and managed-use acknowledgement" onPress={()=>router.push('/(app)/learning-setup')}/>
  </Panel>
  <Panel><SectionHeading icon="shield-account-outline" title="Share guided practice"/><Text style={ui.body}>Sharing lets your currently assigned therapist see guided preferences, participation and related feedback, and assign guided activities. It does not add access to personal communication recordings. Sharing stays off until you enable it.</Text>
   <Text style={ui.small}>Revoking sharing blocks future guided access. It cannot remove copies a therapist previously exported. Changing your assigned therapist requires a fresh sharing decision.</Text>
   {care.sharing?<Action secondary disabled={busy} label="Revoke guided sharing" onPress={()=>{void run(()=>setGuidedSharing(false),'Guided sharing is revoked.');}}/>:<>
    <Switch accessibilityLabel="I have permission to share this learner’s guided practice" value={accepted} onValueChange={setAccepted}/>
    <Text style={ui.small}>I have permission to share this learner’s guided practice with the assigned therapist.</Text>
    <Action disabled={busy||!accepted||!care.profile} label="Enable guided sharing" onPress={()=>{void run(()=>setGuidedSharing(true),'Guided sharing is enabled.');}}/>
   </>}
   {!care.profile&&<Text style={ui.small}>Save and sync the learner plan before enabling sharing.</Text>}
  </Panel>
  {!!notice&&<Text accessibilityRole="alert" style={ui.body}>{notice}</Text>}
  <SectionHeading icon="clipboard-text-outline" title="Guided assignments"/>
  {!care.assignments.length&&<Panel><Text style={ui.heading}>Room for your next step</Text><Text style={ui.body}>No guided assignments yet. Existing general and music assignments remain in the original care screen.</Text></Panel>}
  {care.assignments.map(task=><Panel key={task.id}><Text style={ui.heading}>{ACTIVITIES.find(a=>a.id===task.activity_id)?.title??'Guided activity'}</Text><Text style={ui.body}>{task.notes||'Explore at your own pace.'}</Text>
   <Text style={ui.small}>{task.completed_at?'Marked complete':'Open assignment'}</Text>
   {!task.completed_at&&<><Action secondary label="Open activity" onPress={()=>router.push({pathname:'/(app)/learning-session',params:{assignmentId:task.id}})}/>
    <Action disabled={busy} label="I choose to mark this complete" onPress={()=>{void run(()=>completeGuidedAssignment(task.id),'Assignment marked complete.');}}/></>}
  </Panel>)}
  <SectionHeading icon="comment-text-outline" title="Therapist feedback"/>
  {!care.feedback.length&&<Panel><Text style={ui.body}>No guided feedback yet. Notes from your therapist will appear here.</Text></Panel>}
  {care.feedback.map(note=><Panel key={note.id}><Text style={ui.small}>{new Date(note.created_at).toLocaleDateString()}</Text><Text style={ui.body}>{note.message}</Text></Panel>)}
  <LearningSyncStatus/>
  <Panel><SectionHeading icon="folder-account-outline" title="Your guided history"/><Text style={ui.small}>Export or delete local guided participation, including unsynced activity, without waiting for the cloud.</Text>
   <Action secondary disabled={busy} label="Manage or export local learning data" onPress={()=>router.push('/(app)/learning-data')}/>
   <Action secondary label="Open communication downloads" onPress={()=>router.push('/(app)/communication-download')}/>
  </Panel>
  <SectionHeading icon="history" title="Recent synced participation"/>
  {!care.participation.length&&<Panel><Text style={ui.body}>No synced guided activities yet. Local activities remain available in your learning data.</Text></Panel>}
  {care.participation.slice(0,10).map(row=><Panel key={row.id}><Text style={ui.body}>{ACTIVITIES.find(a=>a.id===row.activityId)?.title} • {new Date(row.createdAt).toLocaleDateString()}</Text>
   <Action secondary disabled={busy} label="Delete this guided activity and its feedback" onPress={()=>Alert.alert('Delete guided activity?','This removes the activity and its feedback when sync succeeds. It does not delete separate speech recordings.',[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>{void run(async()=>{await deleteParticipation(row.id);await syncLearning(true);},'Deletion saved locally. Check sync status for cloud confirmation.');}}])}/>
  </Panel>)}
  <Action secondary label="Existing care and general assignments" onPress={()=>router.push('/(app)/therapy')}/>
  <Action label="Back to Home" onPress={()=>router.replace('/(app)/home')}/>
 </DashboardPage>;
}
