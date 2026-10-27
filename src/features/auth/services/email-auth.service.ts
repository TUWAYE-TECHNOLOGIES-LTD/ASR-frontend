import * as Linking from 'expo-linking';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../../../constants/config';
import { getSupabase } from '../../../../lib/supabase';
import { useAuthStore } from '../../../../store/auth.store';
import { clearLogoutIntent, recordLogoutIntent, restoreApplicationSession } from '../../../../services/session-coordinator';
import { parseAuthCallback } from './callback-parser';
import { assertPasswordRecovery, grantPasswordRecovery, useAuthFlowStore } from '../store/auth-flow.store';

export function emailRedirect(): string {
  return process.env.EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT?.trim() || Linking.createURL('auth/callback');
}
function client() { const value=getSupabase(); if (!value) throw new Error('Account services are unavailable. Please contact support.'); return value; }
function emailValue(email:string) {
  const value=email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Enter a valid email address.');
  return value;
}
export async function requestPasswordReset(email:string) {
  const {error}=await client().auth.resetPasswordForEmail(emailValue(email),{redirectTo:emailRedirect()});
  if (error) throw new Error('A reset email could not be requested. Please wait and retry.');
}
export async function resendConfirmation(email:string) {
  const {error}=await client().auth.resend({type:'signup',email:emailValue(email),options:{emailRedirectTo:emailRedirect()}});
  if (error) throw new Error('A confirmation email could not be requested. Please wait and retry.');
}

let pending: {url:string; promise:Promise<'recovery'|'confirmed'>} | null=null;
export function completeEmailCallback(url:string): Promise<'recovery'|'confirmed'> {
  if (pending?.url===url) return pending.promise;
  if (pending) return Promise.reject(new Error('Another email link is being verified. Please wait.'));
  const promise=(async () => {
    const credentials=parseAuthCallback(url,emailRedirect());
    const supabase=client();
    let recoveryUser:string|null=null;
    const listener=supabase.auth.onAuthStateChange((event,session) => {
      if (event==='PASSWORD_RECOVERY') recoveryUser=session?.user.id ?? null;
    });
    try {
      const result=credentials.mode==='code' ? await supabase.auth.exchangeCodeForSession(credentials.code) : credentials.mode==='otp' ?
        await supabase.auth.verifyOtp({token_hash:credentials.tokenHash,type:credentials.type}) :
        await supabase.auth.setSession({access_token:credentials.accessToken,refresh_token:credentials.refreshToken});
      if (result.error || !result.data.session) throw new Error('This email link could not be verified. Request a new link and open it on the same device.');
      await clearLogoutIntent();
      await restoreApplicationSession();
      const current=useAuthStore.getState();
      if (!current.isReady || current.user?.id!==result.data.session.user.id) throw new Error('Your account could not be verified. Check your connection and retry.');
      const recovery=recoveryUser===current.user.id || credentials.mode==='otp' && credentials.type==='recovery' || credentials.mode==='tokens' && credentials.recovery;
      if (recovery) { grantPasswordRecovery(); return 'recovery'; }
      return 'confirmed';
    } finally { listener.data.subscription.unsubscribe(); }
  })();
  pending={url,promise};
  void promise.finally(() => { if (pending?.promise===promise) pending=null; }).catch(() => undefined);
  return promise;
}
export async function completePasswordReset(password:string) {
  const grant=assertPasswordRecovery();
  if (password.length<8) throw new Error('Use at least 8 characters for your new password.');
  const supabase=client();
  const session=await supabase.auth.getSession();
  const token=session.data.session?.access_token;
  if (!token) throw new Error('Open a fresh password reset email on this device.');
  const {data,error}=await supabase.auth.getUser(token);
  assertPasswordRecovery();
  if (error || data.user?.id!==grant.owner) throw new Error('Your session changed. Open a fresh reset email.');
  // Bind this mutation to the verified token, even if another account signs in
  // while the request is in flight. Never borrow a later SDK session's token.
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),20000);
  try {
    const response=await fetch(`${SUPABASE_URL}/auth/v1/user`,{method:'PUT',signal:controller.signal,
      headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({password})});
    if (!response.ok) throw new Error('Your password could not be updated. Check the password requirements or request a fresh link.');
    const updated=await response.json();
    if (updated.id!==grant.owner) throw new Error('Your session changed. Open a fresh reset email.');
  } finally { clearTimeout(timer); }
  // A late result must never sign out a different account.
  assertPasswordRecovery();
  useAuthFlowStore.getState().clear();
  await recordLogoutIntent();
  await supabase.auth.signOut({scope:'local'});
}
