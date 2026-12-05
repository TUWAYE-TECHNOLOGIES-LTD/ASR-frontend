import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { Action, Loading, Page, ui } from '../components/LearningUI';
import { DashboardPage, DashboardPanel as Panel, SectionHeading } from '../components/DashboardPage';
import { LearningDetailsDialog } from '../components/LearningDetailsDialog';
import { LearningSyncStatus } from '../components/LearningSyncStatus';
import { loadGuidedCare, setGuidedSharing, completeGuidedAssignment, type GuidedCare } from '../services/care.service';
import { deleteParticipation, syncLearning } from '../services/learning.repository';
import { ACTIVITIES } from '../model/learning';
import { captureAccount } from '../../../../services/account-storage';
import { useLang } from '../../../../contexts/LanguageContext';

type Icon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type Details = 'sharing' | 'account' | 'history' | null;

function CareRow({ icon, title, onPress }: {
  icon: Icon; title: string; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.icon}><MaterialCommunityIcons name={icon} size={20} color="#0369A1"/></View>
    <Text style={[styles.label,styles.copy]}>{title}</Text>
    <MaterialCommunityIcons name="chevron-right" size={21} color="#64748B"/>
  </Pressable>;
}

export default function LearningCareScreen() {
  const router = useRouter();
  const { t, interfaceLang } = useLang();
  const focused = useIsFocused();
  const [care, setCare] = useState<GuidedCare | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [details, setDetails] = useState<Details>(null);
  const operation = useRef(false);
  const locale = { EN: 'en-UG', LG: 'lg-UG', SW: 'sw-UG' }[interfaceLang];
  const formatDate = (value: number | string) => new Date(value).toLocaleDateString(locale,
    { day: 'numeric', month: 'short', year: 'numeric' });

  useEffect(() => {
    if (!focused) return;
    let current = true;
    void loadGuidedCare().then(value => {
      if (current) { setCare(value); setFailed(false); }
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [revision, focused]);

  const closeDetails = () => { setAccepted(false); setDetails(null); };
  const run = async (change: () => Promise<unknown>, success: string, onSuccess?: () => void) => {
    if (operation.current) return;
    const account = captureAccount();
    operation.current = true;
    setBusy(true);
    setNotice('');
    try {
      await change();
      account.assertCurrent();
      onSuccess?.();
      setNotice(success);
      setRevision(value => value + 1);
    } catch {
      try { account.assertCurrent(); setNotice(t('care_change_failed')); } catch { /* Account changed. */ }
    } finally {
      operation.current = false;
      setBusy(false);
    }
  };

  if (failed&&!care) return <Page title={t('care_title')}>
    <Text style={ui.body}>{t('care_load_failed')}</Text>
    <Action label={t('care_retry')} onPress={()=>{setFailed(false);setRevision(value=>value+1);}}/>
    <Action secondary label={t('care_local_data')} onPress={()=>router.push('/(app)/learning-data')}/>
  </Page>;
  if (!care) return <Loading retry={()=>setRevision(value=>value+1)}/>;

  const openCount = care.assignments.filter(task=>!task.completed_at).length;
  const changeSharing = (enabled: boolean) => {
    void run(() => setGuidedSharing(enabled), t(enabled?'care_enabled_notice':'care_revoked_notice'), () => {
      setCare(previous=>previous&&{...previous,sharing:enabled});
      closeDetails();
    });
  };

  return <DashboardPage title={t('care_title')} icon="hand-heart-outline">
    {!!notice&&!details&&<Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}

    <View style={styles.overview}>
      <View style={styles.overviewHeader}>
        <View style={styles.copy}>
          <Text style={styles.overviewTitle}>{t('care_sharing_title')}</Text>
          <Text style={styles.overviewStatus}>{t(care.sharing?'care_sharing_on':'care_sharing_off')}</Text>
        </View>
        <MaterialCommunityIcons name={care.sharing?'shield-check-outline':'shield-lock-outline'} size={28} color="#BAE6FD"/>
      </View>
      <Pressable accessibilityRole="button" style={styles.manage} onPress={()=>{setAccepted(false);setNotice('');setDetails('sharing');}}>
        <Text style={styles.manageText}>{t('care_manage_sharing')}</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color="#E0F2FE"/>
      </Pressable>
    </View>

    {failed&&<Panel>
      <Text accessibilityRole="alert" style={ui.small}>{t('care_load_failed')}</Text>
      <Action secondary label={t('care_retry')} onPress={()=>setRevision(value=>value+1)}/>
    </Panel>}

    <SectionHeading icon="clipboard-text-outline" title={t('care_assignments')}/>
    <View style={styles.group}>
      <Text style={styles.groupSummary}>{openCount ? t('care_open_count').replace('{count}',String(openCount)) :
        t(care.assignments.length?'care_all_done':'care_no_assignments')}</Text>
      {care.assignments.map(task=><View key={task.id} style={styles.entry}>
        <Text style={styles.label}>{ACTIVITIES.find(activity=>activity.id===task.activity_id)?.title??t('care_activity')}</Text>
        {!!task.notes&&<Text style={ui.body}>{task.notes}</Text>}
        {task.completed_at ? <Text style={styles.complete}>{t('therapy_attempt_done')}</Text> : <>
          <CareRow icon="play-circle-outline" title={t('care_open_activity')}
            onPress={()=>router.push({pathname:'/(app)/learning-session',params:{assignmentId:task.id}})}/>
          <Action disabled={busy} secondary label={t('care_complete')} onPress={()=>{
            void run(()=>completeGuidedAssignment(task.id),t('care_completed_notice'));
          }}/>
        </>}
      </View>)}
      <CareRow icon="heart-pulse" title={t('care_other_assignments')} onPress={()=>router.push('/(app)/therapy')}/>
    </View>

    <SectionHeading icon="comment-text-outline" title={t('care_feedback')}/>
    <View style={styles.group}>
      {!care.feedback.length&&<Text style={styles.groupSummary}>{t('care_no_feedback')}</Text>}
      {care.feedback.map(note=><View key={note.id} style={styles.entry}>
        <Text style={ui.small}>{formatDate(note.created_at)}</Text>
        <Text style={ui.body}>{note.message}</Text>
      </View>)}
    </View>

    <SectionHeading icon="folder-account-outline" title={t('care_tools')}/>
    <View style={styles.group}>
      <CareRow icon="account-cog-outline" title={t('care_plan')} onPress={()=>setDetails('account')}/>
      <CareRow icon="folder-outline" title={t('care_local_data')} onPress={()=>router.push('/(app)/learning-data')}/>
      <CareRow icon="download-outline" title={t('care_downloads')} onPress={()=>router.push('/(app)/communication-download')}/>
      <CareRow icon="history" title={t('care_synced_history')} onPress={()=>setDetails('history')}/>
      <View style={styles.sync}><LearningSyncStatus compact/></View>
    </View>

    <LearningDetailsDialog visible={focused&&details!==null} onClose={closeDetails}
      title={t(details==='account'?'care_plan':details==='history'?'care_synced_history':'care_sharing_title')}>
      {details==='account'&&<>
        <Text style={ui.body}>{t('care_account_details')}</Text>
        <Action label={t('care_edit_plan')} onPress={()=>{closeDetails();router.push('/(app)/learning-setup');}}/>
      </>}
      {details==='sharing'&&<>
        <Text style={ui.body}>{t('care_sharing_scope')}</Text>
        <Text style={ui.small}>{t('care_sharing_limits')}</Text>
        {care.sharing ? <Action secondary disabled={busy} label={t('care_revoke')} onPress={()=>changeSharing(false)}/> :
          care.profile ? <>
            <View style={styles.permission}>
              <Text style={[ui.small,styles.copy]}>{t('care_permission')}</Text>
              <Switch accessibilityLabel={t('care_permission')} disabled={busy} value={accepted} onValueChange={setAccepted}/>
            </View>
            <Action disabled={busy||!accepted} label={t('care_enable')} onPress={()=>changeSharing(true)}/>
          </> : <Text style={ui.small}>{t('care_plan_required')}</Text>}
        {!!notice&&<Text accessibilityLiveRegion="polite" style={ui.small}>{notice}</Text>}
      </>}
      {details==='history'&&<>
        {!care.participation.length&&<Text style={ui.body}>{t('care_no_history')}</Text>}
        {care.participation.slice(0,10).map(row=><View key={row.id} style={styles.entry}>
          <Text style={styles.label}>{ACTIVITIES.find(activity=>activity.id===row.activityId)?.title??t('care_activity')}</Text>
          <Text style={ui.small}>{formatDate(row.createdAt)}</Text>
          <Action secondary disabled={busy} label={t('care_delete')} onPress={()=>Alert.alert(t('care_delete_confirm'),
            t('care_delete_scope'),[
              { text:t('care_cancel'),style:'cancel' },
              { text:t('care_delete'),style:'destructive',onPress:()=>{
                void run(async()=>{await deleteParticipation(row.id);await syncLearning(true);},t('care_deleted_notice'));
              }},
            ])}/>
        </View>)}
        {!!notice&&<Text accessibilityLiveRegion="polite" style={ui.small}>{notice}</Text>}
      </>}
    </LearningDetailsDialog>
  </DashboardPage>;
}

const styles = StyleSheet.create({
  overview:{padding:18,gap:14,borderRadius:20,backgroundColor:'#0F172A'},
  overviewHeader:{flexDirection:'row',alignItems:'center',gap:12},
  overviewTitle:{fontSize:20,fontWeight:'800',color:'#fff'},
  overviewStatus:{fontSize:14,fontWeight:'700',color:'#BAE6FD'},
  manage:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,borderTopWidth:1,borderTopColor:'#334155',gap:12},
  manageText:{flex:1,color:'#E0F2FE',fontSize:15,fontWeight:'700'},
  group:{borderRadius:18,borderWidth:1,borderColor:'#E2E8F0',backgroundColor:'#fff',overflow:'hidden'},
  groupSummary:{fontSize:14,lineHeight:22,color:'#475569',padding:15},
  row:{minHeight:58,paddingHorizontal:14,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:10,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#E2E8F0'},
  pressed:{backgroundColor:'#F0F9FF'},
  icon:{width:36,height:36,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:'#F0F9FF'},
  copy:{flex:1,gap:3},
  label:{fontSize:15,fontWeight:'700',color:'#0F172A'},
  entry:{padding:15,gap:7,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#E2E8F0'},
  complete:{fontSize:13,fontWeight:'700',color:'#047857'},
  sync:{paddingHorizontal:14,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#E2E8F0'},
  notice:{padding:12,backgroundColor:'#E0F2FE',borderRadius:12,color:'#0C4A6E'},
  permission:{flexDirection:'row',alignItems:'center',gap:12,padding:10,backgroundColor:'#F1F5F9',borderRadius:10},
});
