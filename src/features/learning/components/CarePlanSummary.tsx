import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { loadGuidedCare, loadExistingAssignments, type GuidedCare } from '../services/care.service';
import { ACTIVITIES } from '../model/learning';
import { Action, Panel, ui } from './LearningUI';
export function CarePlanSummary() {
 const [care,setCare]=useState<GuidedCare|null>(null),[error,setError]=useState('');const focused=useIsFocused(),router=useRouter();
 const [existing,setExisting]=useState<Awaited<ReturnType<typeof loadExistingAssignments>>>([]),[existingError,setExistingError]=useState('');
 useEffect(()=>{if(!focused)return;let active=true;setCare(null);setExisting([]);
  void loadGuidedCare().then(value=>{if(active){setCare(value);setError('');}}).catch(()=>{if(active)setError('Care updates are unavailable. Your own activities remain available.');});
  void loadExistingAssignments().then(rows=>{if(active){setExisting(rows);setExistingError('');}}).catch(()=>{if(active)setExistingError('Other assignments could not be refreshed. Open Care to retry.');});
  return ()=>{active=false;};
 },[focused]);
 const tasks=care?.assignments.filter(a=>!a.completed_at)??[];
 return <Panel><Text style={ui.heading}>From your therapist</Text>
  {!!error&&<Text style={ui.small}>{error}</Text>}
  {care&&!tasks.length&&<Text style={ui.body}>No new guided assignments.</Text>}
  {tasks.slice(0,2).map(task=><React.Fragment key={task.id}><Text style={ui.body}>{ACTIVITIES.find(a=>a.id===task.activity_id)?.title??'Guided activity'}</Text><Text style={ui.small}>{task.notes}</Text>
   <Action secondary label="Open assigned activity" onPress={()=>router.push({pathname:'/(app)/learning-session',params:{assignmentId:task.id}})}/></React.Fragment>)}
  {!!care?.feedback[0]&&<><Text style={ui.small}>Latest feedback</Text><Text style={ui.body}>{care.feedback[0].message}</Text></>}
  {!!existingError&&<Text style={ui.small}>{existingError}</Text>}
  {existing.slice(0,2).map(task=><React.Fragment key={task.id}><Text style={ui.body}>{task.content_reference||'Assigned activity'} • {task.task_type}</Text><Text style={ui.small}>{task.notes||'Review the therapist’s instructions in Care.'}</Text></React.Fragment>)}
  {!!existing.length&&<Action secondary label="Review general and music assignments" onPress={()=>router.push('/(app)/therapy')}/>}
  <Action secondary label="Manage care and sharing" onPress={()=>router.push('/(app)/learning-care')}/>
 </Panel>;
}
