import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { completePasswordReset, requestPasswordReset, resendConfirmation } from '../services/email-auth.service';
import { assertPasswordRecovery, useAuthFlowStore } from '../store/auth-flow.store';

type Action = 'forgot'|'confirm'|'reset';
const safeMessages=new Set([
  'The passwords do not match.',
  'Use at least 8 characters for your new password.',
  'Enter a valid email address.',
  'Account services are unavailable. Please contact support.',
  'A reset email could not be requested. Please wait and retry.',
  'A confirmation email could not be requested. Please wait and retry.',
  'Open a fresh password reset email on this device to continue.',
  'Open a fresh password reset email on this device.',
  'Your session changed. Open a fresh reset email.',
  'Your password could not be updated. Check the password requirements or request a fresh link.',
]);
/** Email and passwords stay in memory; neither is placed in route parameters. */
export default function EmailActionScreen({ action }: { action:Action }) {
  const router=useRouter();
  const [email,setEmail]=useState(useAuthFlowStore.getState().email);
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [cooldown,setCooldown]=useState(0);
  useEffect(()=>{
    if (!cooldown) return;
    const timer=setTimeout(()=>setCooldown(value=>Math.max(0,value-1)),1000);
    return ()=>clearTimeout(timer);
  },[cooldown]);
  let recoveryValid=true;
  if (action==='reset') { try { assertPasswordRecovery(); } catch { recoveryValid=false; } }
  const submit=async()=>{
    if (busy || cooldown) return;
    setBusy(true);setError('');setMessage('');
    try {
      if (action==='reset') {
        if (password!==confirmation) throw new Error('The passwords do not match.');
        await completePasswordReset(password);
        setPassword('');setConfirmation('');
        router.replace('/(auth)/login');
        return;
      }
      if (action==='forgot') await requestPasswordReset(email); else await resendConfirmation(email);
      setMessage('If this email address is eligible, an email will arrive shortly. Open the link on this device. Check your spam folder too.');
      setCooldown(30);
    } catch (cause) {
      // Transport errors must not reveal URLs, credentials or server internals.
      setError(cause instanceof Error && safeMessages.has(cause.message) ? cause.message : 'Unable to complete this request. Check your connection and retry.');
    } finally { setBusy(false); }
  };
  return <SafeAreaView style={styles.page}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{flex:1}}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.title}>{action==='forgot'?'Reset your password':action==='confirm'?'Check your email':'Choose a new password'}</Text>
        <Text style={styles.description}>{action==='reset'?'Use at least 8 characters. You will sign in again after saving.':'We will send you a secure link to continue.'}</Text>
        {action==='reset' ? <>
          {!recoveryValid && <Text accessibilityRole="alert" style={styles.error}>Open a fresh password reset email on this device to continue.</Text>}
          <Text style={styles.label}>New password</Text>
          <TextInput accessibilityLabel="New password" style={styles.input} secureTextEntry autoCapitalize="none" textContentType="newPassword" value={password} onChangeText={setPassword} editable={!busy && recoveryValid}/>
          <Text style={styles.label}>Confirm password</Text>
          <TextInput accessibilityLabel="Confirm password" style={styles.input} secureTextEntry autoCapitalize="none" textContentType="newPassword" value={confirmation} onChangeText={setConfirmation} editable={!busy && recoveryValid}/>
        </> : <>
          <Text style={styles.label}>Email address</Text>
          <TextInput accessibilityLabel="Email address" style={styles.input} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" value={email} onChangeText={setEmail} editable={!busy}/>
        </>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!!message && <Text accessibilityLiveRegion="polite" style={styles.description}>{message}</Text>}
        <TouchableOpacity accessibilityRole="button" style={[styles.button,(busy || cooldown>0 || !recoveryValid) && styles.disabled]} disabled={busy || cooldown>0 || !recoveryValid} onPress={submit}>
          {busy?<ActivityIndicator color="#fff"/>:<Text style={styles.buttonText}>{cooldown?`Try again in ${cooldown}s`:action==='reset'?'Save password':action==='confirm'?'Resend confirmation':'Send reset email'}</Text>}
        </TouchableOpacity>
        {action==='reset' && <TouchableOpacity accessibilityRole="button" onPress={()=>router.replace('/(auth)/forgot-password')}><Text style={styles.link}>Request a new reset link</Text></TouchableOpacity>}
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.replace('/(auth)/login')}><Text style={styles.link}>Back to sign in</Text></TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
export const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#fff'},content:{padding:24,paddingTop:64,maxWidth:540,width:'100%',alignSelf:'center',gap:14},
  title:{fontSize:28,fontWeight:'700',color:'#17352e'},description:{fontSize:16,lineHeight:24,color:'#475569'},
  label:{fontSize:15,fontWeight:'600',color:'#17352e'},input:{borderWidth:1,borderColor:'#94a3b8',borderRadius:12,padding:15,fontSize:17,color:'#17352e'},
  button:{backgroundColor:'#146c50',borderRadius:12,padding:17,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'700',fontSize:16},
  disabled:{opacity:0.5},error:{color:'#a51b26',fontSize:15,lineHeight:22},link:{color:'#146c50',paddingVertical:12,fontSize:16,textAlign:'center'},
});
