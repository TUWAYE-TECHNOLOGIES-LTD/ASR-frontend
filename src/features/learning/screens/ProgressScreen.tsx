import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { captureAccount } from '../../../../services/account-storage';
import { getAttemptHistory } from '../../../../services/practice-attempts.repository';
import { summarizeDailyProgress } from '../../../../services/daily-progress.service';
import type { AttemptHistory } from '../../../../types/practice-attempt.types';
import { useLearning } from '../hooks/useLearning';
import { loadParticipation } from '../services/learning.repository';
import { ACTIVITIES, participationSummary, type Participation } from '../model/learning';
import { Action, Loading } from '../components/LearningUI';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
export default function ProgressScreen() {
  const {profile,error,retry}=useLearning(),router=useRouter();
  const focused=useIsFocused();
  const [rows,setRows]=useState<Participation[]|null>(null),[history,setHistory]=useState<AttemptHistory|null>(null),[message,setMessage]=useState(''),[revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!focused)return;
    let active=true;const owner=captureAccount();
    void Promise.all([loadParticipation(),getAttemptHistory()]).then(([participation,attempts])=>{owner.assertCurrent();if(active){setRows(participation);setHistory(attempts);setMessage('');}}).catch(()=>{if(active)setMessage('History could not be loaded. Please retry.');});
    return ()=>{active=false;};
  },[revision,focused]);
  if(error||!profile)return <Loading error={error} retry={retry}/>;
  if(message||!rows)return <Loading error={message} retry={()=>setRevision(n=>n+1)}/>;
  const relevant=rows.filter(r=>r.audience===profile.audience),summary=participationSummary(relevant),child=profile.audience==='child';
  const daily=history?summarizeDailyProgress(history,profile,rows):null;
  const matched={value:daily?.avgScore??null,version:daily?.scoreVersion??null};
  return <SafeAreaView style={styles.page} edges={['top','left','right']}>
    <View style={styles.header}>
      <View style={styles.headerIcon}><MaterialCommunityIcons name="chart-line" size={25} color="#0284C7"/></View>
      <View style={styles.flex}><Text style={styles.eyebrow}>YOUR JOURNEY</Text><Text accessibilityRole="header" style={styles.title}>{child?'Our discoveries':'My progress'}</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open guided practice" onPress={()=>router.push('/(app)/learning-today')} style={styles.headerButton}><MaterialCommunityIcons name="book-open-outline" size={23} color="#0284C7"/></TouchableOpacity>
    </View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.sectionRow}><Text style={styles.heroEyebrow}>TODAY AT A GLANCE</Text><Text style={styles.heroEyebrow}>{daily?.streakDays??0} day streak</Text></View>
        <Text style={styles.heroTitle}>{child?'Every discovery counts.':'Small steps. Your own pace.'}</Text>
        <Text style={styles.heroBody}>Small steps and rest days both belong in your journey.</Text>
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.metricValue}>{daily?.tasksDone??summary.sessions}</Text><Text style={styles.metricLabel}>Activities saved</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{summary.tried}</Text><Text style={styles.metricLabel}>Guided steps</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{daily?.minutesPracticed??0}</Text><Text style={styles.metricLabel}>Saved minutes</Text></View>
        </View>
        <View style={styles.target}><MaterialCommunityIcons name="clock-outline" size={17} color="#BAE6FD"/><Text style={styles.targetText}>{profile.minutes}-minute preferred daily target · Take breaks whenever you need.</Text></View>
      </View>
      <View style={styles.note}><MaterialCommunityIcons name="information-outline" size={21} color="#0284C7"/><Text style={styles.noteText}>Totals include saved practice and guided activities. Time is counted only when recorded; older entries may have no duration. Guided participation is self-reported, not a clinical outcome.</Text></View>
      <View style={styles.sectionRow}><Text accessibilityRole="header" style={styles.sectionTitle}>Recent discoveries</Text><Text style={styles.caption}>Latest {Math.min(relevant.length,10)}</Text></View>
      {relevant.length===0?<View style={styles.empty}>
        <View style={styles.emptyIcon}><MaterialCommunityIcons name="compass-outline" size={34} color="#0284C7"/></View>
        <Text style={styles.cardTitle}>Your journey starts here</Text><Text style={styles.body}>No guided activities saved yet. Explore one whenever you are ready.</Text>
        <Action label={child?'Explore together':'Explore guided practice'} onPress={()=>router.push('/(app)/learning-today')}/>
      </View>:relevant.slice(0,10).map(row=><View key={row.id} style={styles.card}>
        <View style={styles.activityTop}><View style={styles.activityIcon}><MaterialCommunityIcons name={child?'puzzle-outline':'book-open-page-variant-outline'} size={23} color="#0284C7"/></View><View style={styles.flex}>
          <Text style={styles.cardTitle}>{ACTIVITIES.find(a=>a.id===row.activityId)?.title??'Guided activity'}</Text><Text style={styles.caption}>{new Date(row.createdAt).toLocaleDateString()} · English</Text>
        </View></View>
        <View style={styles.tags}><Text style={styles.tag}>{row.stepsTried} steps explored</Text><Text style={styles.tag}>{row.support==='with-support'?'With support':'Independently'}</Text></View>
        <View style={styles.feedback}><MaterialCommunityIcons name="comment-text-outline" size={18} color="#64748B"/><Text style={styles.body}>{row.usefulness==='useful'?'Reported useful':row.usefulness==='unsure'?'Usefulness not yet known':'Not useful that day'}</Text></View>
      </View>)}
      {!child&&<><Text accessibilityRole="header" style={styles.sectionTitle}>Speech practice</Text><View style={styles.card}>
        <View style={styles.activityTop}><View style={styles.activityIcon}><MaterialCommunityIcons name="microphone-outline" size={24} color="#0284C7"/></View><View style={styles.flex}><Text style={styles.cardTitle}>Your practice history</Text><Text style={styles.body}>{history?.attempts.filter(a=>a.activity==='practice').length??0} saved practice attempts</Text></View></View>
        {!!history?.pendingCount&&<Text style={styles.caption}>{history.pendingCount} history changes waiting to sync.</Text>}
        {!!history?.syncError&&<Text style={styles.caption}>Some practice changes could not be synced. Your local history remains available.</Text>}
        {matched.value!==null&&<View style={styles.match}><Text style={styles.cardTitle}>Today’s transcript match · {matched.value}%</Text><Text style={styles.caption}>{matched.version} · Compares recognised text with an expected phrase. This is not a clinical pronunciation or fluency score.</Text></View>}
      </View><LearningSyncStatus/></>}
      <Action label={child?'Explore more together':'Continue guided practice'} onPress={()=>router.push('/(app)/learning-today')}/>
      <Action secondary label={child?'Grown-up · care and feedback':'Care and therapist support'} onPress={()=>router.push('/(app)/learning-care')}/>
      <TouchableOpacity accessibilityRole="button" style={styles.homeLink} onPress={()=>router.replace('/(app)/home')}><Text style={styles.linkText}>Back to Home</Text></TouchableOpacity>
    </ScrollView>
  </SafeAreaView>;
}

// Match the existing dashboard's slate hero, blue accents and rounded cards.
const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#F8FAFC'},flex:{flex:1,gap:4},
  header:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:20,paddingVertical:16,backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#F1F5F9'},
  headerIcon:{width:46,height:46,borderRadius:16,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#BAE6FD'},
  headerButton:{width:44,height:44,borderRadius:14,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'},
  eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1.2,color:'#64748B'},title:{fontSize:23,fontWeight:'800',color:'#0F172A'},
  content:{padding:20,gap:16,width:'100%',maxWidth:760,alignSelf:'center',paddingBottom:36},
  hero:{backgroundColor:'#0F172A',borderRadius:20,padding:20,gap:8},sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  heroEyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:'#7DD3FC'},heroTitle:{fontSize:19,fontWeight:'800',color:'#fff',lineHeight:25},heroBody:{fontSize:11,lineHeight:17,color:'#CBD5E1'},
  metrics:{flexDirection:'row',flexWrap:'wrap',gap:10,paddingVertical:4},metric:{flexGrow:1,flexBasis:75,gap:2},metricValue:{fontSize:17,fontWeight:'800',color:'#fff'},metricLabel:{fontSize:11,lineHeight:17,color:'#CBD5E1'},
  target:{flexDirection:'row',alignItems:'flex-start',gap:8,borderTopWidth:1,borderTopColor:'#334155',paddingTop:8},targetText:{flex:1,color:'#BAE6FD',fontSize:12,lineHeight:19},
  note:{flexDirection:'row',alignItems:'flex-start',gap:10,backgroundColor:'#EFF6FF',borderRadius:14,padding:15},noteText:{flex:1,fontSize:12,lineHeight:19,color:'#475569'},
  sectionTitle:{fontSize:19,fontWeight:'800',color:'#0F172A'},caption:{fontSize:12,lineHeight:19,color:'#64748B'},body:{fontSize:14,lineHeight:22,color:'#475569',flexShrink:1},
  card:{backgroundColor:'#fff',padding:18,borderRadius:20,borderWidth:1,borderColor:'#E2E8F0',gap:14},cardTitle:{fontSize:16,lineHeight:23,fontWeight:'700',color:'#0F172A'},activityTop:{flexDirection:'row',alignItems:'center',gap:12},activityIcon:{height:44,width:44,borderRadius:14,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'},
  tags:{flexDirection:'row',flexWrap:'wrap',gap:8},tag:{fontSize:11,fontWeight:'600',color:'#0369A1',backgroundColor:'#F0F9FF',paddingHorizontal:10,paddingVertical:6,borderRadius:9},feedback:{flexDirection:'row',gap:8,alignItems:'flex-start',borderTopWidth:1,borderTopColor:'#F1F5F9',paddingTop:12},
  empty:{backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:'#E2E8F0',padding:22,gap:14},emptyIcon:{height:62,width:62,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:'#F0F9FF'},
  match:{backgroundColor:'#F8FAFC',borderRadius:12,padding:14,gap:6},homeLink:{minHeight:48,alignItems:'center',justifyContent:'center'},linkText:{fontSize:14,fontWeight:'700',color:'#0284C7'},
});

