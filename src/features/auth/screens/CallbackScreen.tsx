import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { completeEmailCallback } from '../services/email-auth.service';
import { useAuthStore } from '../../../../store/auth.store';
import { styles } from './EmailActionScreen';

export default function CallbackScreen() {
  const incoming=Linking.useURL();
  const router=useRouter();
  const captured=useRef<string|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    void (async()=>{
      const url=captured.current ?? incoming ?? await Linking.getInitialURL();
      if (!active) return;
      if (!url) { setError('Open the link from your email to continue.');return; }
      captured.current=url;
      // Remove credentials from browser history before verification or navigation.
      if (Platform.OS==='web' && typeof window!=='undefined') window.history.replaceState(null,'',window.location.pathname);
      try {
        const outcome=await completeEmailCallback(url);
        if (!active) return;
        if (outcome==='recovery') router.replace('/auth/reset-password');
        else router.replace(useAuthStore.getState().role==='therapist'? '/(therapist)/dashboard':'/(app)/home');
      } catch { if (active) setError('This email link could not be verified. Request a new link and open it on the same device.'); }
    })();
    return ()=>{active=false;};
  },[incoming,router]);
  return <SafeAreaView style={styles.page}><View style={styles.content}>
    <Text style={styles.title}>{error?'Email link unavailable':'Verifying your email link'}</Text>
    {error?<>
      <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
      <TouchableOpacity onPress={()=>router.replace('/(auth)/forgot-password')}><Text style={styles.link}>Request password reset</Text></TouchableOpacity>
      <TouchableOpacity onPress={()=>router.replace('/(auth)/confirm-email')}><Text style={styles.link}>Resend confirmation</Text></TouchableOpacity>
      <TouchableOpacity onPress={()=>router.replace('/(auth)/login')}><Text style={styles.link}>Back to sign in</Text></TouchableOpacity>
    </>:<ActivityIndicator size="large" color="#146c50"/>}
  </View></SafeAreaView>;
}
