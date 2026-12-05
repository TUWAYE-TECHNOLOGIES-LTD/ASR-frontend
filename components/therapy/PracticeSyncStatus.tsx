import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLang } from '../../contexts/LanguageContext';
import { getAttemptHistory, refreshPracticeAttempts, syncPracticeAttempts, subscribePracticeHistory } from '../../services/practice-attempts.repository';
import type { AttemptHistory } from '../../types/practice-attempt.types';

/** A sync failure must not look like an empty history or a successful server save. */
export function PracticeSyncStatus({ onRefreshed, compact, loadFailed }: {
  onRefreshed?: (history: AttemptHistory) => void; compact?: boolean; loadFailed?: boolean;
}) {
  const { t } = useLang();
  const [summary, setSummary] = useState<'loading' | 'pending' | 'synced' | 'device' | 'error'>('loading');
  const [status, setStatus] = useState('Loading sync status…');
  const [refreshing, setRefreshing] = useState(false);
  const update = useCallback(async () => {
    const history = await getAttemptHistory();
    setSummary(history.syncError ? 'error' : history.pendingCount ? 'pending' : history.lastRefreshedAt ? 'synced' : 'device');
    setStatus(history.syncError ?? (history.pendingCount ? `${history.pendingCount} update(s) saved on this device; sync pending.` : history.lastRefreshedAt ? 'Practice history is synced.' : 'Device history loaded; server history has not been verified yet.'));
  }, []);
  useFocusEffect(useCallback(() => {
    let active = true;
    const read = () => { if (active) void update().catch(() => { if (active) {
      setStatus('Sync status is unavailable. Please retry.');
      setSummary('error');
    } }); };
    read();
    const unsubscribe = subscribePracticeHistory(read);
    return () => { active = false; unsubscribe(); };
  }, [update]));
  const retry = async () => {
    setRefreshing(true);
    try { await syncPracticeAttempts(true); const history = await refreshPracticeAttempts(); await update(); onRefreshed?.(history); }
    catch { setStatus('History could not be refreshed. Device records are retained.'); setSummary('error'); }
    finally { setRefreshing(false); }
  };
  if (compact) {
    const state = refreshing ? 'loading' : loadFailed ? 'error' : summary;
    return <View style={styles.syncRow}>
      <View style={styles.syncDetail}>
        <MaterialCommunityIcons name={state === 'synced' ? 'cloud-check-outline' : 'cloud-outline'} size={19} color="#475569" />
        <Text accessibilityLiveRegion="polite" style={styles.status}>{t(`therapy_sync_${state}`)}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('therapy_sync_refresh')}
        accessibilityState={{ disabled: refreshing, busy: refreshing }} disabled={refreshing}
        onPress={() => { void retry(); }} style={styles.refresh}>
        <MaterialCommunityIcons name="refresh" size={21} color={refreshing ? '#64748B' : '#0369A1'} />
      </TouchableOpacity>
    </View>;
  }
  return <View style={{ padding: 12, gap: 8 }}>
    <Text accessibilityLiveRegion="polite">{status}</Text>
    <TouchableOpacity disabled={refreshing} onPress={() => { void retry(); }} accessibilityRole="button">
      <Text>{refreshing ? 'Refreshing…' : 'Refresh / retry sync'}</Text>
    </TouchableOpacity>
  </View>;
}

const styles = StyleSheet.create({
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0', marginTop: 16 },
  syncDetail: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { flex: 1, fontSize: 13, color: '#475569' },
  refresh: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
});
