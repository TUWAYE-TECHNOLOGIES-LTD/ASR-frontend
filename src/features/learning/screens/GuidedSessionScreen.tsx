import React, { useEffect, useRef, useState, useCallback } from 'react';
import { AppState, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { captureAccount } from '../../../../services/account-storage';
import { newAttemptId } from '../../../../services/practice-attempts.repository';
import { speakText, stopSpeech } from '../../../../utils/tts';
import { useLearning } from '../hooks/useLearning';
import { ACTIVITIES, dailyActivity, type LearningActivity, type LearningProfile, type Participation } from '../model/learning';
import { loadGuidedAssignment } from '../services/care.service';
import { saveParticipation } from '../services/learning.repository';
import { Action, Loading, palette, ui } from '../components/LearningUI';
import { DashboardPage, DashboardPanel as Panel } from '../components/DashboardPage';
import { GuidedPracticeHelp, TourAnchor } from '../components/PracticeTour';
import { useLang } from '../../../../contexts/LanguageContext';
import { LanguageDropdownModal } from '../../../../components/LanguageDropdownModal';

export default function GuidedSessionScreen() {
  const {profile,error,retry}=useLearning();
  const {assignmentId}=useLocalSearchParams<{assignmentId?:string}>();
  const [assignedRecord,setAssigned]=useState<{id:string;activity:LearningActivity}|null>(null),[assignmentError,setAssignmentError]=useState(''),[revision,setRevision]=useState(0);
  const assigned=assignedRecord&&assignedRecord.id===assignmentId?assignedRecord.activity:null;
  useEffect(()=>{if(!assignmentId){setAssigned(null);setAssignmentError('');return;}let active=true;
    void loadGuidedAssignment(assignmentId).then(task=>{if(active){const activity=ACTIVITIES.find(a=>a.id===task.activity_id);if(!activity)throw new Error('Unavailable activity');setAssigned({id:assignmentId,activity});setAssignmentError('');}}).catch(()=>{if(active)setAssignmentError('Assignment could not be loaded. Check your connection or open your own daily activity.');});
    return ()=>{active=false;};
  },[assignmentId,revision]);
  if(error||!profile)return <Loading error={error} retry={retry}/>;
  if(assignmentId&&(assignmentError||!assigned))return <Loading error={assignmentError} retry={()=>setRevision(n=>n+1)}/>;
  if(assigned&&assigned.audience!==profile.audience)return <Loading error="This assignment uses a different learner experience. Ask the managing adult or therapist to check the plan." retry={()=>setRevision(n=>n+1)}/>;
  return <Session key={`${profile.audience}:${assigned?.id??profile.goal}:${assignmentId??'daily'}`} profile={profile} activity={assigned??dailyActivity(profile)} assignmentId={assignmentId}/>;
}
function Session({profile,activity,assignmentId}:{profile:LearningProfile;activity:LearningActivity;assignmentId?:string}) {
  const {t}=useLang();
  const router=useRouter(),owner=useRef(captureAccount()).current,id=useRef(newAttemptId()).current;
  const [decisions,setDecisions]=useState<('tried'|'skipped')[]>([]),[choice,setChoice]=useState('');
  const [support,setSupport]=useState<Participation['support']>(profile.audience==='child'||profile.intake?.status==='complete'&&profile.intake.withSupport?'with-support':'independent');
  const [usefulness,setUsefulness]=useState<Participation['usefulness']>('unsure');
  const [message,setMessage]=useState(''),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false),[seconds,setSeconds]=useState(0);
  const [audioState,setAudioState]=useState<'idle'|'loading'|'playing'>('idle'),[audioError,setAudioError]=useState('');
  const audioTicket=useRef(0);
  const cancelExample=useCallback(()=>{audioTicket.current++;stopSpeech();setAudioState('idle');setAudioError('');},[]);
  const clock=useRef({active:false,last:0,total:0}),alive=useRef(true),saving=useRef(false),advancing=useRef(false),finished=useRef(false);
  const updateClock=useCallback(()=>{const c=clock.current;if(c.active){const now=Date.now();c.total+=Math.max(0,now-c.last);c.last=now;}return Math.floor(c.total/1000);},[]);
  useFocusEffect(useCallback(()=>{
    alive.current=true;clock.current.active=!finished.current;clock.current.last=Date.now();
    const listener=AppState.addEventListener('change',state=>{updateClock();clock.current.active=state==='active'&&!finished.current;clock.current.last=Date.now();if(state!=='active')stopSpeech();});
    const timer=setInterval(()=>setSeconds(updateClock()),1000);
    return ()=>{alive.current=false;audioTicket.current++;updateClock();clock.current.active=false;clearInterval(timer);listener.remove();stopSpeech();};
  },[updateClock]));
  useEffect(()=>{advancing.current=false;},[decisions.length]);
  const step=activity.steps[decisions.length],child=profile.audience==='child';
  const example=step?.choices?.find(option=>option.label===choice)?.example??step?.example??'';
  const listen=async()=>{
    cancelExample();const ticket=audioTicket.current;setAudioState('loading');
    const current=()=>alive.current&&ticket===audioTicket.current;
    try {await speakText(example,'en',{scope:'exercise',
      onPlaying:()=>{if(current())setAudioState('playing');},
      onDone:()=>{if(current())setAudioState('idle');},
      onError:error=>{if(current())setAudioError(error.message||'Model audio is unavailable. Please retry.');},
    });}catch{if(current()){setAudioState('idle');setAudioError('Audio could not start. Please retry.');}}
  };
  const next=(decision:'tried'|'skipped')=>{
    if(advancing.current)return;
    try {owner.assertCurrent();}catch{setMessage('Your account changed. Please return to Today.');return;}
    advancing.current=true;cancelExample();
    if(decisions.length+1===activity.steps.length){setSeconds(updateClock());clock.current.active=false;finished.current=true;}
    setDecisions(rows=>[...rows,decision]);setChoice('');setMessage('');
  };
  const save=async()=>{
    if(saving.current)return;saving.current=true;setBusy(true);setMessage('');
    try {
      owner.assertCurrent();
      await saveParticipation({version:1,id,activityId:activity.id,audience:profile.audience,goal:activity.goal,language:'EN',createdAt:Date.now(),seconds:updateClock(),...(assignmentId?{assignmentId}:{}),
        stepsTried:decisions.filter(d=>d==='tried').length,stepsSkipped:decisions.filter(d=>d==='skipped').length,support,usefulness});
      owner.assertCurrent();if(alive.current){clock.current.active=false;setSaved(true);}
    } catch {if(alive.current)setMessage('This activity could not be saved. Your choices are still here; please retry.');}
    finally {saving.current=false;if(alive.current)setBusy(false);}
  };
  return <DashboardPage title={t(child?'tour_play_title':'tour_guided_title')} icon={child?'puzzle-outline':'book-open-outline'} eyebrow={step?`STEP ${decisions.length+1} OF ${activity.steps.length}`:'ACTIVITY COMPLETE'} headline={step?activity.title:saved?'Your activity is saved':'You explored together'} description={child?'A small adventure, at your own pace.':'Communicate in a way that works for you.'} badges={['English',seconds>=profile.minutes*60?'Time target reached':`${Math.floor(seconds/60)} min explored · ${profile.minutes}-min target`]} headerAction={<LanguageDropdownModal />}>
    {step?<Panel>
      <View style={{height:52,width:52,borderRadius:16,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name={step.icon} size={34} color={child?palette.child:palette.accent} accessibilityElementsHidden importantForAccessibility="no"/></View>
      <Text style={ui.heading}>{step.prompt}</Text><Text style={ui.body}>{example}</Text>
      {!!step.choices&&<View style={ui.row}>{step.choices.map(option=><Action key={option.label} secondary={choice!==option.label} label={option.label} onPress={()=>{cancelExample();setChoice(option.label);}}/>)}</View>}
      {!profile.quietMode&&<>
        <Action secondary label={audioState==='loading'?'Preparing model audio…':audioState==='playing'?'Playing example…':'Listen to an example'} disabled={audioState!=='idle'||!example} onPress={()=>{void listen();}}/>
        {audioState!=='idle'&&<Action secondary label="Stop audio" onPress={cancelExample}/>}
        {audioState==='loading'&&<Text accessibilityLiveRegion="polite" style={ui.small}>The speech model may take a moment to start. You can stop or continue the activity.</Text>}
        {!!audioError&&<Text accessibilityRole="alert" style={ui.error}>{audioError} The words and pictures remain available.</Text>}
      </>}
      <Text style={ui.small}>Point, speak, gesture or listen. You can continue without being recognised by a microphone.</Text>
      <GuidedPracticeHelp target="next" />
      <TourAnchor id="next"><Action label={t('tour_next')} onPress={()=>next('tried')}/></TourAnchor>
      <Action secondary label={t('tour_skip_step')} onPress={()=>next('skipped')}/>
    </Panel>:<>
      <Panel><MaterialCommunityIcons name="star-outline" size={48} color={palette.child}/><Text style={ui.heading}>{decisions.filter(d=>d==='tried').length} steps explored</Text>
        <Text style={ui.body}>Participation counts. This is not a test of speech ability.</Text>
        {!saved&&<>
          <Text style={ui.heading}>How did you take part?</Text>
          <Action secondary={support!=='independent'} label="On my own" onPress={()=>setSupport('independent')}/>
          <Action secondary={support!=='with-support'} label="With support" onPress={()=>setSupport('with-support')}/>
          <Text style={ui.heading}>Was this useful today?</Text>
          {([['useful','Useful'],['unsure','Not sure yet'],['not-today','Not for today']] as const).map(([value,label])=><Action key={value} secondary={usefulness!==value} label={label} onPress={()=>setUsefulness(value)}/>)}
          <GuidedPracticeHelp target="save" />
          <TourAnchor id="save"><Action label={t(busy?'tour_saving':'tour_save')} disabled={busy} onPress={save}/></TourAnchor>
        </>}
        {saved&&<Text style={ui.body}>Saved on this device. Cloud sync will retry when available. Therapist access requires your sharing permission; an assignment is only marked complete when you choose to do so in Care.</Text>}
      </Panel>
      <Panel><Text style={ui.heading}>Try it away from the screen</Text><Text style={ui.body}>With someone you trust, use a greeting or request in any way that works for you. Your communication board is available too.</Text></Panel>
    </>}
    {!!message&&<Text accessibilityRole="alert" style={ui.error}>{message}</Text>}
    {saved&&<><GuidedPracticeHelp target="history" /><TourAnchor id="history"><Action secondary label={t('tour_progress')} onPress={()=>router.push('/(app)/progress')}/></TourAnchor></>}
    <Action secondary label="Speak • communicate now" onPress={()=>{stopSpeech();router.push('/(app)/communication');}}/>
    <Action secondary label={saved?'Back to Today':'Rest • leave without saving this activity'} onPress={()=>{stopSpeech();router.replace('/(app)/home');}}/>
  </DashboardPage>;
}
