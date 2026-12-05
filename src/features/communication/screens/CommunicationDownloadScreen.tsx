import React, { useCallback, useRef, useState } from 'react';
import { Alert, AppState, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Action, Page, Panel, ui } from '../../learning/components/LearningUI';
import { ESSENTIAL_PHRASES, downloadEssentialPack, removeEssentialPack } from '../services/essential-pack';
import { removePublicCorePack } from '../services/public-core';
import { captureAccount } from '../../../../services/account-storage';
export default function CommunicationDownloadScreen() {
  const router=useRouter(),active=useRef(false),controller=useRef<AbortController|null>(null);
  const [busy,setBusy]=useState(false),[count,setCount]=useState(0),[message,setMessage]=useState('');
  useFocusEffect(useCallback(()=>{
    active.current=true;const listener=AppState.addEventListener('change',state=>{if(state!=='active')controller.current?.abort();});
    return ()=>{active.current=false;controller.current?.abort();listener.remove();};
  },[]));
  const prepare=async()=>{
    if(controller.current)return;const request=new AbortController();controller.current=request;setBusy(true);setMessage('');setCount(0);
    try {await downloadEssentialPack(request.signal,n=>{if(active.current)setCount(n);});if(active.current)setMessage('Download finished. Return to Speak and test each message before using the pack offline.');}
    catch {if(active.current)setMessage('Download did not finish. Previous downloaded messages remain available. Check your connection and account speech access.');}
    finally {controller.current=null;if(active.current)setBusy(false);}
  };
  const remove=(all:boolean)=>Alert.alert(all?'Remove shared offline audio?':'Remove account download?',all?'This removes the fixed-message audio stored on this device. Text cards remain available after sign-in.':'This removes only this account’s downloaded audio. The shared fixed-message pack remains available.',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:()=>{
    void (async()=>{if(busy||controller.current)return;const account=captureAccount();setBusy(true);try{if(all)await removePublicCorePack(account.assertCurrent);else await removeEssentialPack();account.assertCurrent();if(active.current)setMessage('Selected downloaded audio removed. Text cards remain available.');}catch{if(active.current)setMessage('Some audio could not be removed. Please retry.');}finally{if(active.current)setBusy(false);}})();
  }}]);
  return <Page title="Prepare communication audio" subtitle="Grown-up controls">
    <Panel><Text style={ui.body}>This downloads {ESSENTIAL_PHRASES.length} English messages using up to eight authenticated speech requests. It uses device storage and your account’s speech allowance.</Text>
      <Text style={ui.small}>Downloads are stored separately from the disposable speech cache. A message card remains available without audio. This is not an emergency calling service.</Text>
      <Action label={busy?`Downloading ${count}/${ESSENTIAL_PHRASES.length}…`:'Download English audio'} disabled={busy} onPress={()=>{void prepare();}}/>
      {busy&&<Action secondary label="Cancel download" onPress={()=>controller.current?.abort()}/>}
    </Panel>
    {!!message&&<Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
    <Action secondary disabled={busy} label="Remove this account’s downloaded audio" onPress={()=>remove(false)}/>
    <Action secondary disabled={busy} label="Remove shared fixed-message audio from this device" onPress={()=>remove(true)}/>
    <Action secondary label="Back to Speak" onPress={()=>router.replace('/(app)/essential-speak')}/>
  </Page>;
}
