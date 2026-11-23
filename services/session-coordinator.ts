import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';
import { useAuthStore } from '../store/auth.store';
import { usePaymentStore } from '../store/payment.store';
import { refreshAccess } from './subscription.service';
import { recordingsRepository } from './recordings.repository';

const LOGOUT_INTENT = 'tuwaye:explicit-signout:v1';
let revision = 0;
let latestResolution: Promise<void> = Promise.resolve();

/** A stalled auth request must produce a retryable error, not an endless splash. */
async function boundedSessionRead<T>(work:PromiseLike<T>):Promise<T> {
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{return await Promise.race([Promise.resolve(work),new Promise<never>((_,reject)=>{
    timer=setTimeout(()=>reject(new Error('Session check timed out. Please retry.')),30000);
  })]);}finally{if(timer)clearTimeout(timer);}
}

export function invalidateAppSession() {
  ++revision;
  usePaymentStore.getState().revoke();
  useAuthStore.getState().logout();
}
export async function recordLogoutIntent() {
  await AsyncStorage.setItem(LOGOUT_INTENT, 'true');
  invalidateAppSession();
}
export async function signOutOfApplication() {
  try {
    await recordLogoutIntent();
  } catch {
    throw new Error('Sign out could not be saved on this device. Please retry.');
  }
  try {
    await getSupabase()?.auth.signOut({ scope: 'local' });
  } catch {
    // The persisted logout intent blocks session restoration when cleanup fails.
  }
}
export async function clearLogoutIntent() {
  await AsyncStorage.removeItem(LOGOUT_INTENT);
}

async function resolveSession(session: Session | null, ticket: number) {
  if (ticket !== revision) return;
  if (!session || await AsyncStorage.getItem(LOGOUT_INTENT) === 'true') {
    if (ticket === revision) invalidateAppSession();
    return;
  }
  if (ticket !== revision) return;
  const store = useAuthStore.getState();
  if (store.user?.id !== session.user.id) usePaymentStore.getState().revoke();
  store.setUser({ id: session.user.id, email: session.user.email ?? '' });
  const generation = useAuthStore.getState().generation;
  const current = () => ticket === revision && useAuthStore.getState().generation === generation;
  try {
    const client = getSupabase();
    if (!client) throw new Error('Authentication is not configured.');
    const { data: verified, error } = await boundedSessionRead(client.auth.getUser(session.access_token));
    if (!current()) return;
    if (error || verified.user?.id !== session.user.id) {
      if (error?.status === 401 || error?.status === 403) { invalidateAppSession(); return; }
      throw new Error('Session could not be verified. Check your connection and retry.');
    }
    const { data: profile, error: profileError } = await boundedSessionRead(client.from('profiles')
      .select('role, account_status').eq('id', session.user.id).single());
    if (!current()) return;
    if (profileError || !profile) throw new Error('Profile could not be loaded. Please retry.');
    if (profile.account_status === 'suspended') throw new Error('This account is suspended.');
    useAuthStore.getState().setUser({ id: verified.user.id, email: verified.user.email ?? '',
      fullName: verified.user.user_metadata?.full_name });
    useAuthStore.setState({ isReady: true, role: profile.role, authError: null });
    // Background I/O never holds navigation hostage. Each operation checks ownership.
    void refreshAccess().catch(() => undefined);
    void recordingsRepository.syncPending().catch(() => undefined);
  } catch (error) {
    if (current()) useAuthStore.setState({ isReady: false,
      authError: error instanceof Error ? error.message : 'Session initialization failed. Please retry.' });
  }
}

export function observeSession(session: Session | null) {
  const ticket = ++revision;
  if (!session) { invalidateAppSession(); return; }
  if (useAuthStore.getState().user?.id !== session.user.id) {
    useAuthStore.setState({ isReady: false, authError: null });
  }
  // Supabase's listener must return before issuing further auth/network calls.
  latestResolution = Promise.resolve().then(() => resolveSession(session, ticket));
  void latestResolution.catch(() => undefined);
}

export async function restoreApplicationSession(options:{background?:boolean}={}) {
  const ticket = ++revision;
  const current=useAuthStore.getState();
  // Permission dialogs and Android interruptions can briefly background the app.
  // Do not unmount an already verified screen merely to check the same session.
  // resolveSession still clears readiness on account changes, denial or failure.
  const keepReady=options.background&&current.isReady&&current.isAuthenticated&&!!current.role&&!current.authError;
  useAuthStore.setState({ isReady: !!keepReady, authError: null });
  const client = getSupabase();
  if (!client) {
    if (ticket === revision) invalidateAppSession();
    return;
  }
  try {
    const signedOut = await AsyncStorage.getItem(LOGOUT_INTENT) === 'true';
    if (ticket !== revision) { await latestResolution; return; }
    if (signedOut) { invalidateAppSession(); return; }
    const { data, error } = await boundedSessionRead(client.auth.getSession());
    if (ticket !== revision) { await latestResolution; return; }
    if (error) throw error;
    await resolveSession(data.session, ticket);
    if (ticket !== revision) await latestResolution;
  } catch {
    if (ticket === revision) useAuthStore.setState({ isReady: false,
      authError: 'Unable to restore your session. Retry when connected.' });
  }
}
