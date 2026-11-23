import React, { useEffect, useState } from 'react';
import { Redirect, useRootNavigationState, useSegments } from 'expo-router';
import { AppState, Text, TouchableOpacity, View } from 'react-native';
import BrandedSplash from '../branding/BrandedSplash';
import { getSupabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import { usePaymentStore } from '../../store/payment.store';
import { observeSession, restoreApplicationSession, signOutOfApplication } from '../../services/session-coordinator';
import { refreshAccess } from '../../services/subscription.service';
import { stopSpeech } from '../../utils/tts';
import { cancelPendingSpeech } from '../../services/tts.service';
import { clearSpeechDiagnostics } from '../../services/speech-diagnostics';
import { refreshPracticeAttempts, syncPracticeAttempts } from '../../services/practice-attempts.repository';
import { syncRecordingOutbox } from '../../services/recordings.repository';
import { syncLearning } from '../../src/features/learning/services/learning.repository';

/** Sole session restoration/listener owner. AuthGuard remounts protected trees. */
export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  // Show the existing brand animation once per launch, including restored sessions.
  const [brandReady, setBrandReady] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setBrandReady(true), 2200);
    return () => clearTimeout(timer);
  }, []);
  const segments = useSegments();
  const navigation = useRootNavigationState();
  const { user, isHydrated, isReady, isAuthenticated, generation, authError, role } = useAuthStore();
  useEffect(() => {
    if (!isHydrated) return;
    const client = getSupabase();
    const subscription = client?.auth.onAuthStateChange((_event, session) => observeSession(session));
    void restoreApplicationSession();
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        client?.auth.startAutoRefresh();
        void restoreApplicationSession({background:true});
      } else client?.auth.stopAutoRefresh();
    });
    return () => { subscription?.data.subscription.unsubscribe(); appState.remove(); };
  }, [isHydrated]);
  useEffect(() => { stopSpeech(); cancelPendingSpeech(); clearSpeechDiagnostics();
    return () => { stopSpeech(); cancelPendingSpeech(); }; }, [generation]);
  useEffect(() => {
    if (!isReady || !user) return;
    void refreshPracticeAttempts().catch(() => undefined);
    const retry = () => {
      if (AppState.currentState !== 'active') return;
      void syncPracticeAttempts().catch(() => undefined);
      void syncRecordingOutbox().catch(() => undefined);
      void syncLearning().catch(() => undefined);
    };
    const timer = setInterval(retry, 30000);
    retry();
    return () => clearInterval(timer);
  }, [isReady, user, generation]);
  const expiry = usePaymentStore(s => s.snapshot?.expiresAt);
  const checkedAt = usePaymentStore(s => s.snapshot?.checkedAt);
  useEffect(() => {
    const raw = expiry;
    if (!isReady || !user || !raw) return;
    const timer = setTimeout(() => { void refreshAccess().catch(() => undefined); },
      Math.max(1000, Math.min(2147483647, new Date(raw).getTime() - Date.now())));
    return () => clearTimeout(timer);
  }, [isReady, user, expiry, checkedAt]);
  const overlay = authError ? <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
    <Text>{authError}</Text>
    <TouchableOpacity onPress={() => { void restoreApplicationSession(); }}><Text>Retry</Text></TouchableOpacity>
    {signOutError && <Text accessibilityRole="alert">{signOutError}</Text>}
    <TouchableOpacity disabled={signingOut} onPress={async () => {
      setSigningOut(true);
      setSignOutError('');
      try { await signOutOfApplication(); }
      catch (error) { setSignOutError(error instanceof Error ? error.message : 'Sign out failed. Please retry.'); }
      finally { setSigningOut(false); }
    }}><Text>{signingOut ? 'Signing out…' : 'Sign out'}</Text></TouchableOpacity>
  </View> : !brandReady || !isHydrated || !isReady ? <BrandedSplash /> : null;
  const group = segments[0];
  const protectedGroup = group === '(app)' || group === '(therapist)' || String(group) === 'communication-card';
  const entry = !group || (group as string) === 'index';
  const emailAction = group === '(auth)' && (segments[1] === 'forgot-password' || segments[1] === 'confirm-email');
  let redirect: React.ReactNode = null;
  if (navigation?.key && !overlay) {
    if (!isAuthenticated && protectedGroup) redirect = <Redirect href="/(auth)/login" />;
    else if (isAuthenticated && (entry || group === '(auth)' && !emailAction)) {
      redirect = <Redirect href={role === 'therapist' ? '/(therapist)/dashboard' : '/(app)/home'} />;
    } else if (!isAuthenticated && entry) redirect = <Redirect href="/(auth)" />;
  }
  // Keep the root navigator mounted on its first render. AuthGuard prevents
  // protected screens mounting until verification; the overlay blocks public UI.
  return <View style={{ flex: 1 }}>
    {children}
    {redirect}
    {overlay && <View style={{ position: 'absolute', inset: 0, backgroundColor: '#fff' }}>{overlay}</View>}
  </View>;
}
