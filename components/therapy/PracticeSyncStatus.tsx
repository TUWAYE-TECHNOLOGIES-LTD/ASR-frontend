import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';
import { getAttemptHistory, refreshPracticeAttempts, syncPracticeAttempts, subscribePracticeHistory } from '../../services/practice-attempts.repository';
import type { AttemptHistory } from '../../types/practice-attempt.types';

/** A sync failure must not look like an empty history or a successful server save. */
export function PracticeSyncStatus({ onRefreshed }: { onRefreshed?: (history: AttemptHistory) => void }) {
  const [status, setStatus] = useState('Loading sync status…');
  const [refreshing, setRefreshing] = useState(false);
  const update = useCallback(async () => {
    const history = await getAttemptHistory();
    setStatus(history.syncError ?? (history.pendingCount ? `${history.pendingCount} update(s) saved on this device; sync pending.` : history.lastRefreshedAt ? 'Practice history is synced.' : 'Device history loaded; server history has not been verified yet.'));
  }, []);
  useFocusEffect(useCallback(() => {
    let active = true;
    const read = () => { if (active) void update().catch(() => { if (active) setStatus('Sync status is unavailable. Please retry.'); }); };
    read();
    const unsubscribe = subscribePracticeHistory(read);
    return () => { active = false; unsubscribe(); };
  }, [update]));
  const retry = async () => {
    setRefreshing(true);
    try { await syncPracticeAttempts(true); const history = await refreshPracticeAttempts(); await update(); onRefreshed?.(history); }
    catch { setStatus('History could not be refreshed. Device records are retained.'); }
    finally { setRefreshing(false); }
  };
  return <View style={{ padding: 12, gap: 8 }}>
    <Text accessibilityLiveRegion="polite">{status}</Text>
    <TouchableOpacity disabled={refreshing} onPress={() => { void retry(); }} accessibilityRole="button">
      <Text>{refreshing ? 'Refreshing…' : 'Refresh / retry sync'}</Text>
    </TouchableOpacity>
  </View>;
}
