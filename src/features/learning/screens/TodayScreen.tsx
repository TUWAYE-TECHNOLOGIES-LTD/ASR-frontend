import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { captureAccount } from '../../../../services/account-storage';
import { Action, Loading, palette, ui } from '../components/LearningUI';
import { DashboardPage, DashboardPanel as Panel, SectionHeading } from '../components/DashboardPage';
import { useLearning } from '../hooks/useLearning';
import { dailyActivity, participationSummary } from '../model/learning';
import { loadParticipation } from '../services/learning.repository';
import { useAdultControls } from '../services/adult-controls';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
import { CarePlanSummary } from '../components/CarePlanSummary';
import { TourAnchor } from '../components/PracticeTour';
import { useLang } from '../../../../contexts/LanguageContext';

export default function TodayScreen() {
  const {t}=useLang();
  const {profile,error,retry}=useLearning(),router=useRouter();
  const [count,setCount]=useState<number|null>(null);
  useFocusEffect(useCallback(()=>{let active=true;const owner=captureAccount();void loadParticipation().then(rows=>{owner.assertCurrent();if(active)setCount(participationSummary(rows.filter(r=>r.audience===profile?.audience)).sessions);}).catch(()=>{if(active)setCount(null);});return ()=>{active=false;};},[profile?.audience]));
  if(error||!profile)return <Loading error={error} retry={retry}/>;
  const activity=dailyActivity(profile),child=profile.audience==='child';
  return <DashboardPage title={child?'Play & learn':'Guided learning'} icon={child?'puzzle-outline':'book-open-outline'} eyebrow={child?'PLAY TOGETHER':'YOUR LEARNING PLAN'} headline={child?'Ready for a little adventure?':'Your practice, your pace'} description={child?'Choose, explore and take turns with your grown-up.':'Make room for the conversations that matter to you.'} badges={[`${profile.minutes}-minute preferred target`,'English activities']}>
    <Panel><View style={ui.row}><MaterialCommunityIcons name={child?'map-marker-path':'account-voice'} size={36} color={child?palette.child:palette.accent}/><Text style={ui.heading}>{activity.title}</Text></View>
      <Text style={ui.body}>{activity.description}</Text><Text style={ui.small}>{profile.minutes}-minute daily target • three optional steps • English activity</Text>
      <TourAnchor id="today-guided"><Action label={t(child?'tour_play_title':'tour_start')} onPress={()=>router.push('/(app)/learning-session')}/></TourAnchor>
      <Text style={ui.small}>Try, point, listen or skip. There are no scores to unlock the next step.</Text>
    </Panel>
    <Panel><SectionHeading icon="message-text-outline" title="Communication, anytime"/>
    <Action secondary label="Speak • communicate now" onPress={()=>router.push('/(app)/communication')}/>
    <Action secondary label="Open the offline communication card" onPress={()=>router.push('/communication-card')}/>
    <Text style={ui.small}>Communication is always a choice. You do not need to finish an activity first.</Text></Panel>
    {!child&&<><CarePlanSummary/><LearningSyncStatus/></>}
    <Panel><SectionHeading icon="white-balance-sunny" title="Your day"/><Text style={ui.body}>{count===null?'Activity history could not be loaded.':count?`${count} guided ${count===1?'activity':'activities'} explored today.`:'Start when you are ready. Rest days are welcome.'}</Text>
      <Action secondary label="See participation and practice history" onPress={()=>router.push('/(app)/progress')}/>
    </Panel>
    <Text style={ui.small}>New guided activities are currently in English. Existing language options are available in communication and the exercise library. These activities are not a clinical assessment.</Text>
    <Panel><SectionHeading icon="tune-variant" title={child?'Grown-up controls':'Plan and preferences'}/>
    <Action secondary label={child?'Grown-up • plan and preferences':'Adjust my plan'} onPress={()=>router.push('/(app)/learning-setup')}/>
    {child&&<Action secondary label="Lock grown-up controls" onPress={()=>useAdultControls.getState().clear()}/>}
    <Action secondary label={child?'Grown-up • local learning data':'My local learning data'} onPress={()=>router.push('/(app)/learning-data')}/>
    {!child&&<><Action secondary label="Explore the exercise library" onPress={()=>router.push('/(app)/practice')}/><Action secondary label="My care and therapist support" onPress={()=>router.push('/(app)/therapy')}/><Action secondary label="Account and settings" onPress={()=>router.push('/(app)/settings')}/></>}</Panel>
  </DashboardPage>;
}
