import React, { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Loading, Page, Panel, ui } from '../components/LearningUI';
import { useLearning } from '../hooks/useLearning';
import { minuteOptions, type LearningProfile } from '../model/learning';
import { saveLearningProfile } from '../services/learning.repository';
import { useAdultControls } from '../services/adult-controls';

export default function LearningSetupScreen() {
  const {profile,error,retry}=useLearning(),router=useRouter();
  const [draft,setDraft]=useState<LearningProfile|null>(null),[acknowledged,setAcknowledged]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{if(profile)setDraft(current=>current??profile);},[profile]);
  if(error||!draft)return <Loading error={error} retry={retry}/>;
  const save=async()=>{
    if(busy)return;setBusy(true);setMessage('');
    try {await saveLearningProfile(draft,{management:draft.audience==='child'?'caregiver_declared':'self',acknowledged});useAdultControls.getState().clear();router.replace('/(app)/home');}
    catch {setMessage('Preferences could not be saved. Please retry.');}
    finally {setBusy(false);}
  };
  return <Page title="Make this experience yours" subtitle="Choose the experience for the learner using this account. One learner per account; changing style does not create a separate patient profile.">
    <Panel><Text style={ui.heading}>Experience</Text>
      <Text style={ui.body}>{draft.audience==='child'?'Child • play with a grown-up':'Adult • everyday practice'}</Text>
      <Action secondary label="Review learner, languages and communication preferences" onPress={()=>router.push('/(app)/intake')}/>
    </Panel>
    <Panel><Text style={ui.heading}>What would you like to explore?</Text>
      {([['everyday','Everyday requests'],['words','Useful words'],['conversation','Stories and conversation']] as const).map(([goal,label])=><Action key={goal} secondary={draft.goal!==goal} label={label} onPress={()=>setDraft({...draft,goal})}/>)}
      <Text style={ui.small}>These preferences guide optional activities. They do not diagnose a condition or replace a therapist’s plan.</Text>
    </Panel>
    <Panel><Text style={ui.heading}>Daily practice target</Text><View style={ui.row}>
      {minuteOptions(draft.audience).map(minutes=><Action key={minutes} secondary={draft.minutes!==minutes} label={`${minutes} minutes`} onPress={()=>setDraft({...draft,minutes})}/>)}
    </View><Text style={ui.small}>Take breaks or finish sooner. The target is a preference, not a treatment prescription.</Text></Panel>
    <Panel><Text style={ui.heading}>Quiet play</Text><Text style={ui.body}>Hide spoken-example buttons. There is no autoplay or flashing celebration.</Text>
      <Switch accessibilityLabel="Quiet play" value={draft.quietMode} onValueChange={quietMode=>setDraft({...draft,quietMode})}/>
    </Panel>
    {draft.audience==='child'&&<Panel><Text style={ui.body}>Child activities are designed for shared play with the adult managing this account. This account’s existing profile and history must belong to this learner; use a separate learner account for another person. Recording, personal information and sharing still require appropriate permission.</Text>
      <View style={ui.row}><Switch accessibilityLabel="I will manage and support this learner’s use" value={acknowledged} onValueChange={setAcknowledged}/><Text style={ui.small}>I will manage and support this learner’s use.</Text></View>
    </Panel>}
    {!!message&&<Text accessibilityRole="alert" style={ui.error}>{message}</Text>}
    <Action label={busy?'Saving…':'Save my plan'} disabled={busy||draft.audience==='child'&&!acknowledged} onPress={save}/>
    <Action secondary label="Back to Today" onPress={()=>router.replace('/(app)/home')}/>
  </Page>;
}
