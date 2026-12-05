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
import { ACTIVITIES, type Participation } from '../model/learning';
import { Action, Loading } from '../components/LearningUI';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
import { LearningDetailsDialog } from '../components/LearningDetailsDialog';
import { useLang } from '../../../../contexts/LanguageContext';
export default function ProgressScreen() {
  const {profile,error,retry}=useLearning(),router=useRouter();
  const focused=useIsFocused();
  const { t, interfaceLang } = useLang();
  const [showTotals, setShowTotals] = useState(false);
  const [rows,setRows]=useState<Participation[]|null>(null),[history,setHistory]=useState<AttemptHistory|null>(null),[message,setMessage]=useState(''),[revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!focused)return;
    let active=true;const owner=captureAccount();
    void Promise.all([loadParticipation(),getAttemptHistory()]).then(([participation,attempts])=>{owner.assertCurrent();if(active){setRows(participation);setHistory(attempts);setMessage('');}}).catch(()=>{if(active)setMessage('History could not be loaded. Please retry.');});
    return ()=>{active=false;};
  },[revision,focused]);
  if(error||!profile)return <Loading error={error} retry={retry}/>;
  if(message||!rows)return <Loading error={message} retry={()=>setRevision(n=>n+1)}/>;
  const relevant=rows.filter(r=>r.audience===profile.audience),child=profile.audience==='child';
  const now = Date.now();
  const today = new Date(now).toDateString();
  const stepsToday = relevant.reduce((total, row) => new Date(row.createdAt).toDateString() === today ? total + row.stepsTried : total, 0);
  const dateLocale = { EN: 'en-UG', LG: 'lg-UG', SW: 'sw-UG' }[interfaceLang];
  const daily=history?summarizeDailyProgress(history,profile,rows,now):null;
  return <SafeAreaView style={styles.page} edges={['top','left','right']}>
    <View style={styles.header}>
      <View style={styles.headerIcon}><MaterialCommunityIcons name="chart-line" size={25} color="#0284C7"/></View>
      <View style={styles.flex}><Text accessibilityRole="header" style={styles.title}>{t(child?'progress_child_title':'progress_title')}</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open guided practice" onPress={()=>router.push('/(app)/learning-today')} style={styles.headerButton}><MaterialCommunityIcons name="book-open-outline" size={23} color="#0284C7"/></TouchableOpacity>
    </View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.sectionRow}>
          <Text accessibilityRole="header" style={styles.heroTitle}>{t('progress_today')}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('progress_totals_title')}
            onPress={()=>setShowTotals(true)} style={styles.infoButton}>
            <MaterialCommunityIcons name="information-outline" size={23} color="#BAE6FD"/>
          </TouchableOpacity>
        </View>
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.metricValue}>{daily?.tasksDone??0}</Text><Text style={styles.metricLabel}>{t('progress_activities')}</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{stepsToday}</Text><Text style={styles.metricLabel}>{t('progress_steps')}</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{daily?.minutesPracticed??0}</Text><Text style={styles.metricLabel}>{t('progress_minutes')}</Text></View>
        </View>
        <View style={styles.target}>
          <Text style={styles.targetText}>{t('progress_goal').replace('{minutes}', String(profile.minutes))}</Text>
          {(daily?.streakDays??0)>0&&<Text style={styles.targetText}>{t('progress_streak').replace('{days}', String(daily?.streakDays))}</Text>}
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{t('progress_recent_guided')}</Text>
      {relevant.length===0?<View style={styles.empty}>
        <View style={styles.activityTop}><View style={styles.activityIcon}><MaterialCommunityIcons name="book-open-outline" size={23} color="#0284C7"/></View>
          <Text style={[styles.cardTitle, styles.flex]}>{t('progress_no_guided')}</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" style={styles.homeLink} onPress={()=>router.push('/(app)/learning-today')}>
          <Text style={styles.linkText}>{t(child?'tour_play_title':'tour_start')}</Text>
          <MaterialCommunityIcons name="arrow-right" size={18} color="#0369A1"/>
        </TouchableOpacity>
      </View>:<View style={styles.list}>{relevant.slice(0,10).map(row=><View key={row.id} style={styles.activityRow}>
        <View style={styles.activityTop}><View style={styles.activityIcon}><MaterialCommunityIcons name={child?'puzzle-outline':'book-open-page-variant-outline'} size={23} color="#0284C7"/></View><View style={styles.flex}>
          <Text style={styles.cardTitle}>{ACTIVITIES.find(a=>a.id===row.activityId)?.title??'Guided activity'}</Text><Text style={styles.caption}>{new Date(row.createdAt).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })} · English</Text>
        </View></View>
        <View style={styles.tags}><Text style={styles.tag}>{row.stepsTried} steps explored</Text><Text style={styles.tag}>{row.support==='with-support'?'With support':'Independently'}</Text></View>
        <View style={styles.feedback}><MaterialCommunityIcons name="comment-text-outline" size={18} color="#64748B"/><Text style={styles.body}>{row.usefulness==='useful'?'Reported useful':row.usefulness==='unsure'?'Usefulness not yet known':'Not useful that day'}</Text></View>
      </View>)}</View>}
      {!child&&<><Text accessibilityRole="header" style={styles.sectionTitle}>Speech practice</Text><View style={styles.card}>
        <View style={styles.activityTop}><View style={styles.activityIcon}><MaterialCommunityIcons name="microphone-outline" size={24} color="#0284C7"/></View><View style={styles.flex}><Text style={styles.cardTitle}>{history?.attempts.filter(a=>a.activity==='practice').length??0} saved practice attempts</Text></View></View>
        {!!history?.pendingCount&&<Text style={styles.caption}>{history.pendingCount} history changes waiting to sync.</Text>}
        {!!history?.syncError&&<Text style={styles.caption}>Some practice changes could not be synced. Your local history remains available.</Text>}
        {daily?.avgScore!=null&&<View style={styles.match}>
          <Text style={styles.cardTitle}>{t('therapy_match_label').replace('{score}', String(daily.avgScore))}</Text>
          <Text style={styles.caption}>{t('progress_match_description')}</Text>
        </View>}
        <LearningSyncStatus compact />
      </View></>}
      {relevant.length>0&&<Action label={t(child?'tour_play_title':'tour_start')} onPress={()=>router.push('/(app)/learning-today')}/>}
      <Action secondary label={child?'Grown-up · care and feedback':'Care and therapist support'} onPress={()=>router.push('/(app)/learning-care')}/>
    </ScrollView>
    <LearningDetailsDialog visible={focused&&showTotals} title={t('progress_totals_title')} onClose={()=>setShowTotals(false)}>
      <Text style={styles.body}>{t('progress_totals_activities')}</Text>
      <Text style={styles.body}>{t('progress_totals_time')}</Text>
      <Text style={styles.body}>{t('progress_totals_steps')}</Text>
    </LearningDetailsDialog>
  </SafeAreaView>;
}

// Match the existing dashboard's slate hero, blue accents and rounded cards.
const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#F8FAFC'},flex:{flex:1,gap:4},
  header:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:20,paddingVertical:16,backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#F1F5F9'},
  headerIcon:{width:46,height:46,borderRadius:16,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#BAE6FD'},
  headerButton:{width:44,height:44,borderRadius:14,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'},
  title:{fontSize:23,fontWeight:'800',color:'#0F172A'},
  content:{padding:20,gap:16,width:'100%',maxWidth:760,alignSelf:'center',paddingBottom:36},
  hero:{backgroundColor:'#0F172A',borderRadius:20,padding:20,gap:8},sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  heroTitle:{flex:1,fontSize:20,fontWeight:'800',color:'#fff',lineHeight:26},
  infoButton:{width:44,height:44,borderRadius:14,backgroundColor:'#1E293B',alignItems:'center',justifyContent:'center'},
  metrics:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingVertical:4},metric:{flexGrow:1,flexBasis:72,gap:3},metricValue:{fontSize:25,fontWeight:'800',fontVariant:['tabular-nums'],color:'#fff'},metricLabel:{fontSize:12,lineHeight:18,color:'#CBD5E1'},
  target:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:8,borderTopWidth:1,borderTopColor:'#334155',paddingTop:10},targetText:{color:'#BAE6FD',fontSize:12,lineHeight:19},
  sectionTitle:{fontSize:19,fontWeight:'800',color:'#0F172A'},caption:{fontSize:12,lineHeight:19,color:'#64748B'},body:{fontSize:14,lineHeight:22,color:'#475569',flexShrink:1},
  card:{backgroundColor:'#fff',padding:18,borderRadius:20,borderWidth:1,borderColor:'#E2E8F0',gap:14},cardTitle:{fontSize:16,lineHeight:23,fontWeight:'700',color:'#0F172A'},activityTop:{flexDirection:'row',alignItems:'center',gap:12},activityIcon:{height:44,width:44,borderRadius:14,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'},
  tags:{flexDirection:'row',flexWrap:'wrap',gap:8},tag:{fontSize:11,fontWeight:'600',color:'#0369A1',backgroundColor:'#F0F9FF',paddingHorizontal:10,paddingVertical:6,borderRadius:9},feedback:{flexDirection:'row',gap:8,alignItems:'flex-start',borderTopWidth:1,borderTopColor:'#F1F5F9',paddingTop:12},
  empty:{backgroundColor:'#fff',borderRadius:18,borderWidth:1,borderColor:'#E2E8F0',paddingHorizontal:16,paddingTop:14,paddingBottom:4},
  list:{backgroundColor:'#fff',borderRadius:18,borderWidth:1,borderColor:'#E2E8F0',paddingHorizontal:16},
  activityRow:{paddingVertical:14,gap:8,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#E2E8F0'},
  match:{backgroundColor:'#F8FAFC',borderRadius:12,padding:14,gap:6},homeLink:{minHeight:44,flexDirection:'row',alignItems:'center',gap:8},linkText:{flexShrink:1,fontSize:14,fontWeight:'700',color:'#0369A1'},
});

