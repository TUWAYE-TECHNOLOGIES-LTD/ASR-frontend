import React, { useContext, useEffect, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLang } from '../../../../contexts/LanguageContext';
import { usePayment } from '../../../../hooks/usePayment';
import { captureAccount } from '../../../../services/account-storage';
import { DashboardPage, DashboardPanel as Panel, SectionHeading } from '../components/DashboardPage';
import { Action, Loading, ui } from '../components/LearningUI';
import { LearningProfileContext } from '../components/ExperienceBoundary';
import { dailyActivity, minuteOptions, type LearningProfile } from '../model/learning';
import { LANGUAGE_OPTIONS, parseIntake, type IntakeLanguage, type LearnerIntake } from '../model/intake';
import { saveLearningProfile, syncLearning } from '../services/learning.repository';

type Complete=Extract<LearnerIntake,{status:'complete'}>;
const languageName={EN:'Ugandan English',LG:'Luganda',SW:'Kiswahili'};
export default function IntakeScreen() {
  const profile=useContext(LearningProfileContext),router=useRouter(),{lang,interfaceLang,applyPreferences}=useLang();
  const [leaving,setLeaving]=useState(false);
  useEffect(()=>{
    // Navigate only after the boundary observes the persisted decision. Otherwise
    // its old profile can redirect Home straight back to this screen.
    if(leaving&&profile?.intake)router.replace(profile.audience==='child'?'/(app)/learning-today':'/(app)/home');
  },[leaving,profile,router]);
  const {isPremium,planType}=usePayment();
  const [draft,setDraft]=useState<LearningProfile|null>(null),[step,setStep]=useState(0);
  const [recipient,setRecipient]=useState<Complete['recipient']|null>(null),[age,setAge]=useState<Complete['ageBand']>('prefer-not');
  const [languages,setLanguages]=useState<IntakeLanguage[]>([]),[uiLanguage,setUiLanguage]=useState<IntakeLanguage>(interfaceLang),[speechLanguage,setSpeechLanguage]=useState<IntakeLanguage>(lang);
  const [communication,setCommunication]=useState<Complete['communication']|null>(null),[support,setSupport]=useState(false);
  const [acknowledged,setAcknowledged]=useState(false),[noticeAccepted,setNoticeAccepted]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{
    if(!profile||draft)return;setDraft(profile);
    if(profile.intake?.status==='complete'){
      const p=profile.intake;setRecipient(p.recipient);setAge(p.ageBand);setLanguages(p.languages);setUiLanguage(p.interfaceLanguage);setSpeechLanguage(p.speechLanguage);setCommunication(p.communication);setSupport(p.withSupport);
    }
  },[profile,draft]);
  if(!draft)return <Loading retry={()=>{}}/>;
  const chooseRecipient=(value:Complete['recipient'])=>{
    setRecipient(value);setAge('prefer-not');setSupport(value!=='self');setAcknowledged(false);
    const audience=value==='child'?'child':'adult';setDraft({...draft,audience,minutes:minuteOptions(audience).includes(draft.minutes)?draft.minutes:5});
  };
  const toggleLanguage=(value:IntakeLanguage)=>{
    const next=languages.includes(value)?languages.filter(item=>item!==value):[...languages,value];setLanguages(next);
    if(!next.includes(speechLanguage)&&next.length)setSpeechLanguage(next[0]);
  };
  const save=async(defer=false)=>{
    if(busy||leaving)return;
    if(defer&&profile?.intake){setLeaving(true);return;}
    const owner=captureAccount();setBusy(true);setMessage('');
    try {
      const intake:LearnerIntake=defer?{version:1,status:'deferred'}:parseIntake({version:1,status:'complete',recipient,ageBand:age,languages,interfaceLanguage:uiLanguage,speechLanguage,communication,withSupport:support,noticeAccepted});
      // Deferral preserves the existing plan; partial answers never overwrite it.
      const updated=defer?{...profile!,intake}:{...draft,intake};
      await saveLearningProfile(updated,defer?undefined:{management:recipient==='self'?'self':'caregiver_declared',acknowledged:recipient==='self'||acknowledged});
      owner.assertCurrent();if(!defer)applyPreferences(uiLanguage,speechLanguage);
      setLeaving(true);void syncLearning().catch(()=>undefined);
    }catch{setMessage('Setup could not be saved. Please review your answers and retry.');}
    finally{setBusy(false);}
  };
  const valid=step===0?!!recipient&&(recipient==='self'||acknowledged):step===1?languages.length>0&&languages.includes(speechLanguage):step===2?!!communication:step===4?noticeAccepted:true;
  return <DashboardPage key={step} title="Getting to know you" icon="account-heart-outline" eyebrow={`SETUP · ${step+1} OF 5`} headline={['Who is this account for?','Your languages','How do you communicate?','Your starting plan','Review and begin'][step]} description="A few preferences help us choose your starting experience. This is not a diagnosis or a speech test.">
    {step===0&&<Panel><Text style={ui.small}>One learner per account. Keep the account name and history associated with that learner.</Text>
      {([['self','Myself'],['child','A child I manage'],['supported-adult','An adult I support']] as const).map(([value,label])=><Action key={value} secondary={recipient!==value} label={label} onPress={()=>chooseRecipient(value)}/>)}
      {!!recipient&&<><SectionHeading icon="calendar-outline" title="Learner age group (optional)"/>
        {(recipient==='child'?[['under6','Under 6'],['6to12','6–12'],['13to17','13–17'],['prefer-not','Prefer not to say']]:[['18to64','18–64'],['65plus','65 or older'],['prefer-not','Prefer not to say']]).map(([value,label])=><Action key={value} secondary={age!==value} label={label} onPress={()=>setAge(value as Complete['ageBand'])}/>)}
      </>}
      {!!recipient&&recipient!=='self'&&<><Switch accessibilityLabel="I have permission to manage this learner’s account" value={acknowledged} onValueChange={setAcknowledged}/><Text style={ui.small}>I have permission to manage this learner’s account. For a child, an authorized adult must complete setup and support their use. This declaration does not verify guardianship.</Text></>}
    </Panel>}
    {step===1&&<Panel><SectionHeading icon="translate" title="Languages used by the learner"/>
      {LANGUAGE_OPTIONS.map(code=><Action key={code} secondary={!languages.includes(code)} label={languageName[code]} onPress={()=>toggleLanguage(code)}/>)}
      <Text style={ui.heading}>Interface language</Text><Text style={ui.small}>Language of the app’s existing translated menus. New guided content is currently English.</Text>
      <View style={ui.row}>{LANGUAGE_OPTIONS.map(code=><Action key={code} secondary={uiLanguage!==code} label={code==='EN'?'English':languageName[code]} onPress={()=>setUiLanguage(code)}/>)}</View>
      <Text style={ui.heading}>Default speech and practice language</Text>
      {languages.map(code=><Action key={code} secondary={speechLanguage!==code} label={languageName[code]} onPress={()=>setSpeechLanguage(code)}/>)}
    </Panel>}
    {step===2&&<Panel><SectionHeading icon="message-text-outline" title="Preferred way to start communicating"/>
      {([['speech','Speaking'],['typing','Typing'],['symbols','Pictures / symbols'],['mixed','A combination']] as const).map(([value,label])=><Action key={value} secondary={communication!==value} label={label} onPress={()=>setCommunication(value)}/>)}
      <Text style={ui.small}>You can switch methods whenever you want. Speaking is never required to use a communication card.</Text>
      <Switch accessibilityLabel="I prefer help from a communication partner" value={support} onValueChange={setSupport}/><Text style={ui.small}>I prefer help from a communication partner.</Text>
      <Switch accessibilityLabel="Hide spoken examples in guided activities" value={draft.quietMode} onValueChange={quietMode=>setDraft({...draft,quietMode})}/><Text style={ui.small}>Quiet activities: hide spoken-example buttons. There is no autoplay.</Text>
    </Panel>}
    {step===3&&<Panel><SectionHeading icon="compass-outline" title={recipient==='child'?'Choose a shared-play starting point':'What matters most to you?'}/>
      {([['everyday','Expressing everyday needs'],['words','Exploring useful words'],['conversation','Stories and everyday conversations']] as const).map(([goal,label])=><Action key={goal} secondary={draft.goal!==goal} label={label} onPress={()=>setDraft({...draft,goal})}/>)}
      <Text style={ui.heading}>Preferred daily time</Text><View style={ui.row}>{minuteOptions(draft.audience).map(minutes=><Action key={minutes} secondary={draft.minutes!==minutes} label={`${minutes} minutes`} onPress={()=>setDraft({...draft,minutes})}/>)}</View><Text style={ui.small}>A flexible preference, not a treatment prescription. Rest or stop whenever you need.</Text>
    </Panel>}
    {step===4&&<><Panel><SectionHeading icon="check-circle-outline" title="Your starting experience"/>
      <Text style={ui.body}>{draft.audience==='child'?'Shared play with a grown-up':'Adult practice'} · {draft.minutes} minutes preferred daily</Text>
      <Text style={ui.body}>First guided activity: {dailyActivity(draft).title} (English)</Text>
      <Text style={ui.body}>Interface: {uiLanguage} · Speech/practice: {languageName[speechLanguage]}</Text>
      <Text style={ui.body}>Communication: {communication} · {support?'With support':'Independent use'} · {draft.quietMode?'Quiet activities':'Optional audio examples'}</Text>
      <Text style={ui.small}>{isPremium&&planType==='organisation'?'Your existing organization-sponsored Pro access is recognized.':'You can connect a therapist or organization later through Profile & Settings and Care.'} This setup does not enable therapist sharing.</Text>
    </Panel><Panel><SectionHeading icon="shield-check-outline" title="Your information and choices"/>
      <Text style={ui.small}>These preferences are saved to this learner account and queued for cloud sync. If guided sharing is already enabled, your assigned therapist can see the setup preferences. Manage sharing in Care, and export or change preferences in learning data and settings.</Text>
      <Text style={ui.small}>No recording is made during setup. Microphone permission is requested when you choose to record. Speech you submit is processed by our deployed services; separate saved recordings have their own controls.</Text>
      <Switch accessibilityLabel="I understand how these setup preferences are saved and shared" value={noticeAccepted} onValueChange={setNoticeAccepted}/><Text style={ui.small}>I understand how these setup preferences are saved and shared.</Text>
    </Panel></>}
    {!!message&&<Text accessibilityRole="alert" style={ui.error}>{message}</Text>}
    <Action disabled={busy||!valid} label={busy?'Saving…':step===4?'Save and begin':'Continue'} onPress={()=>{if(step===4)void save();else setStep(step+1);}}/>
    {step>0&&<Action secondary disabled={busy} label="Back" onPress={()=>setStep(step-1)}/>}
    <Action secondary disabled={busy} label="Keep my current plan · set up later" onPress={()=>{void save(true);}}/>
    {profile?.intake?.status==='complete'&&<Action secondary disabled={busy} label="Clear my setup answers" onPress={()=>Alert.alert('Clear setup answers?','This removes the setup answers locally and queues the cloud update. Your practice history and current daily plan are kept.',[{text:'Cancel',style:'cancel'},{text:'Clear answers',style:'destructive',onPress:()=>{
      setBusy(true);void saveLearningProfile({...profile,intake:{version:1,status:'deferred'}})
        .then(()=>{setLeaving(true);void syncLearning().catch(()=>undefined);})
        .catch(()=>setMessage('Answers could not be cleared. Please retry.')).finally(()=>setBusy(false));
    }}])}/>}
    <Action secondary disabled={busy} label="I need to communicate now" onPress={()=>router.push('/communication-card')}/>
  </DashboardPage>;
}
