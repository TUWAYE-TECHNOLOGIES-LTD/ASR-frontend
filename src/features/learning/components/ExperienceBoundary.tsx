import React, { useEffect, useRef, useState } from 'react';
import { AppState, Text, TextInput, View } from 'react-native';
import { Redirect, useRouter, useSegments } from 'expo-router';
import { useLearning } from '../hooks/useLearning';
import { adultControlsAvailable, unlockAdultControls, useAdultControls } from '../services/adult-controls';
import { Action, Loading, Page, ui } from './LearningUI';
import { childRoutePolicy } from '../model/navigation';
import { useLang } from '../../../../contexts/LanguageContext';

export const LearningProfileContext=React.createContext<import('../model/learning').LearningProfile|null>(null);
/** All app routes, including direct links, pass this boundary before mounting. */
export function ExperienceBoundary({children}:{children:React.ReactNode}) {
  const {profile,error,retry}=useLearning(true),segments=useSegments(),router=useRouter();
  const route=String(segments[1]??'');
  const initialSetup=useRef(false);
  const wasInSetup=useRef(false);
  useEffect(()=>{
    // Relock only once navigation has left setup, so the adult gate cannot
    // remove the navigator before the exit action has been handled.
    if(wasInSetup.current&&route!=='intake')useAdultControls.getState().clear();
    wasInSetup.current=route==='intake';
  },[route]);
  useEffect(()=>{if(route!=='intake')initialSetup.current=false;else if(profile&&!profile.intake)initialSetup.current=true;},[route,profile]);
  const {applyPreferences}=useLang();
  const intake=profile?.intake;
  useEffect(()=>{if(intake?.status==='complete')applyPreferences(intake.interfaceLanguage,intake.speechLanguage);},[intake,applyPreferences]);
  const grant=useAdultControls(state=>state.grant);
  const [password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{
    const listener=AppState.addEventListener('change',state=>{if(state!=='active'){setPassword('');useAdultControls.getState().clear();}});
    const timer=grant?setTimeout(()=>useAdultControls.getState().clear(),Math.max(0,grant.expiresAt-Date.now())):undefined;
    return ()=>{listener.remove();if(timer)clearTimeout(timer);};
  },[grant]);
  if(error || !profile)return <Loading error={error} retry={retry}/>;
  if(!profile.intake&&route!=='intake'&&route!=='essential-speak')return <LearningProfileContext.Provider value={profile}>
    {children}
    <View style={{position:'absolute',inset:0,backgroundColor:'#fff'}}><Loading retry={retry}/><Redirect href="/(app)/intake"/></View>
  </LearningProfileContext.Provider>;
  if(route==='intake'&&(!profile.intake||initialSetup.current))return <LearningProfileContext.Provider value={profile}>{children}</LearningProfileContext.Provider>;
  const policy=profile.audience==='child'?childRoutePolicy(route,adultControlsAvailable()):'allow';
  if(policy==='play-home')return <Redirect href="/(app)/learning-today"/>;
  if(policy==='speak')return <Redirect href="/(app)/essential-speak"/>;
  if(policy==='allow')return <LearningProfileContext.Provider value={profile}>{children}</LearningProfileContext.Provider>;
  const unlock=async()=>{
    if(busy)return;setBusy(true);setMessage('');
    try {await unlockAdultControls(password);setPassword('');}
    catch {setPassword('');setMessage('Unable to unlock. Check the account password and connection.');}
    finally {setBusy(false);}
  };
  return <Page title="Grown-up controls" subtitle="Ask the adult managing this account to continue.">
    <Text style={ui.body}>Account and payment screens require the account password during child play. Controls lock again after five minutes or when the app goes into the background.</Text>
    <TextInput accessibilityLabel="Account password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!busy} style={ui.input}/>
    {!!message&&<Text accessibilityRole="alert" style={ui.error}>{message}</Text>}
    <Action label={busy?'Checking…':'Unlock controls'} onPress={unlock} disabled={busy||!password}/>
    <Action label="Back to play" secondary onPress={()=>router.replace('/(app)/home')}/>
    <Action label="I need to communicate" secondary onPress={()=>router.replace('/(app)/communication')}/>
  </Page>;
}
