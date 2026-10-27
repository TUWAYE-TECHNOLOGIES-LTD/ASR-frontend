import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TextInput } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { Action, Loading, Page, Panel, ui } from '../components/LearningUI';
import { loadGuidedCare, assignGuidedActivity, addGuidedFeedback, type GuidedCare } from '../services/care.service';
import { ACTIVITIES } from '../model/learning';
import { newRecordId } from '../../../../utils/identifiers';
export default function TherapistLearningScreen() {
 const {patientId}=useLocalSearchParams<{patientId:string}>(),router=useRouter();
 const [care,setCare]=useState<GuidedCare|null>(null),[error,setError]=useState(''),[revision,setRevision]=useState(0),[activityId,setActivityId]=useState(''),[notes,setNotes]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const alive=useRef(false),assignmentId=useRef(newRecordId());
 const focused=useIsFocused();
 useEffect(()=>{assignmentId.current=newRecordId();setNotes('');setMessage('');},[patientId]);
 useEffect(()=>{
  if(!focused)return;let current=true;
  alive.current=true;setCare(null);setError('');void loadGuidedCare(patientId).then(value=>{if(current){setCare(value);setActivityId(ACTIVITIES.find(a=>a.audience===value.profile?.audience)?.id??'');}}).catch(()=>{if(current)setError('Guided practice is unavailable. The learner must sync a plan and explicitly share it with their currently assigned therapist.');});
  return ()=>{current=false;alive.current=false;};
 },[patientId,revision,focused]);
 if(error||!care)return <Loading error={error} retry={()=>setRevision(n=>n+1)}/>;
 const assign=async()=>{if(busy)return;setBusy(true);setMessage('');try{await assignGuidedActivity(patientId,activityId,notes,assignmentId.current);if(alive.current){assignmentId.current=newRecordId();setNotes('');setMessage('Guided activity assigned.');}}catch{if(alive.current)setMessage('Assignment could not be confirmed. Retry the same selection or reload to check before creating another.');}finally{if(alive.current)setBusy(false);}};
 return <Page title="Guided practice review" subtitle="Shared learning participation is not a clinical assessment. Review the latest 100 records.">
  <Panel><Text style={ui.heading}>Assign a suitable activity</Text>
   {ACTIVITIES.filter(a=>a.audience===care.profile?.audience).map(a=><Action key={a.id} secondary={activityId!==a.id} label={a.title} onPress={()=>setActivityId(a.id)} disabled={busy}/>)}
   <TextInput accessibilityLabel="Assignment instructions" style={ui.input} multiline maxLength={2000} value={notes} onChangeText={setNotes} editable={!busy} placeholder="Instructions for this learner"/>
   <Action disabled={busy||!activityId} label={busy?'Assigning…':'Assign guided activity'} onPress={()=>{void assign();}}/>
   {!!message&&<Text accessibilityRole="alert" style={ui.body}>{message}</Text>}
  </Panel>
  {!care.participation.length&&<Text style={ui.body}>No synced guided participation is available yet.</Text>}
  {care.participation.map(row=><FeedbackForm key={row.id} id={row.id} title={ACTIVITIES.find(a=>a.id===row.activityId)?.title??'Guided activity'} detail={`${new Date(row.createdAt).toLocaleDateString()} • ${row.stepsTried} steps explored • ${row.support}`} notes={care.feedback.filter(n=>n.participation_id===row.id).map(n=>n.message)}/>)}
  <Action secondary label="Refresh access and records" onPress={()=>setRevision(n=>n+1)}/>
  <Action secondary label="Back to patient" onPress={()=>router.back()}/>
 </Page>;
}
function FeedbackForm({id,title,detail,notes}:{id:string;title:string;detail:string;notes:string[]}) {
 const [message,setMessage]=useState(''),[result,setResult]=useState(''),[busy,setBusy]=useState(false);const key=useRef(newRecordId()),alive=useRef(false);
 useFocusEffect(useCallback(()=>{alive.current=true;return ()=>{alive.current=false;};},[]));
 const send=async()=>{if(busy)return;setBusy(true);setResult('');try{await addGuidedFeedback(id,message,key.current);if(alive.current){key.current=newRecordId();setMessage('');setResult('Feedback saved. Refresh to see the updated record.');}}catch{if(alive.current)setResult('Feedback could not be confirmed. Retry the same message or refresh to check.');}finally{if(alive.current)setBusy(false);}};
 return <Panel><Text style={ui.heading}>{title}</Text><Text style={ui.small}>{detail}</Text>{notes.map((note,index)=><Text key={index} style={ui.body}>{note}</Text>)}
  <TextInput accessibilityLabel={`Feedback for ${title}`} style={ui.input} multiline maxLength={2000} value={message} onChangeText={setMessage} editable={!busy} placeholder="Specific, supportive feedback"/>
  <Action secondary disabled={busy||!message.trim()} label="Save feedback" onPress={()=>{void send();}}/>{!!result&&<Text accessibilityRole="alert" style={ui.small}>{result}</Text>}
 </Panel>;
}
