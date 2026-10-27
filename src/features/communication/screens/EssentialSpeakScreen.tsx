import React, { useCallback, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { speakText, stopSpeech } from '../../../../utils/tts';
import { captureAccount } from '../../../../services/account-storage';
import { Action, Page, Panel, palette, ui } from '../../learning/components/LearningUI';
import { useLearning } from '../../learning/hooks/useLearning';
import { ESSENTIAL_PHRASES, inspectEssentialPack, downloadEssentialPack } from '../services/essential-pack';

export default function EssentialSpeakScreen() {
  const {profile}=useLearning(),router=useRouter();
  const [selected,setSelected]=useState<typeof ESSENTIAL_PHRASES[number]>(ESSENTIAL_PHRASES[0]);
  const [ready,setReady]=useState<Awaited<ReturnType<typeof inspectEssentialPack>>['ready']>({});
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[count,setCount]=useState(0);
  const active=useRef(false),download=useRef<AbortController|null>(null),playRevision=useRef(0);
  useFocusEffect(useCallback(()=>{
    active.current=true;const owner=captureAccount();
    void inspectEssentialPack().then(pack=>{owner.assertCurrent();if(active.current)setReady(pack.ready);}).catch(()=>{if(active.current)setMessage('Audio is not ready on this device. You can still show the message card.');});
    const listener=AppState.addEventListener('change',state=>{if(state!=='active'){download.current?.abort();playRevision.current++;stopSpeech();}});
    return ()=>{active.current=false;download.current?.abort();playRevision.current++;stopSpeech();listener.remove();};
  },[]));
  const prepare=async()=>{
    if(download.current)return;
    const controller=new AbortController();download.current=controller;setBusy(true);setCount(0);setMessage('');
    try {
      await downloadEssentialPack(controller.signal,n=>{if(active.current)setCount(n);});
      const pack=await inspectEssentialPack();if(active.current){setReady(pack.ready);setMessage('English audio is downloaded. You can use these messages without a connection.');}
    } catch {if(active.current)setMessage('Audio download did not finish. Your previous downloaded messages and the message card remain available.');}
    finally {download.current=null;if(active.current)setBusy(false);}
  };
  const play=async()=>{
    const ticket=++playRevision.current;stopSpeech();
    setMessage('');
    try {
      const pack=await inspectEssentialPack();if(!active.current||ticket!==playRevision.current)return;setReady(pack.ready);
      const uri=pack.ready[selected.id];
      if(!uri){setMessage('Audio for this message is not downloaded. Show this card, or ask the managing adult to download audio.');return;}
      await speakText(selected.text,'en',{localUri:uri,onError:()=>{if(active.current)setMessage('Audio could not play. Your message card is still available.');}});
    } catch {if(active.current)setMessage('Audio could not be opened. Your message card is still available.');}
  };
  return <Page child={profile?.audience==='child'} title="My words, my choice" subtitle="Choose a message. Show it to someone, or play downloaded English audio.">
    <Panel><Text style={ui.small}>YOUR MESSAGE</Text><Text accessibilityLiveRegion="polite" style={[ui.title,{fontSize:34}]}>{selected.text}</Text>
      <Action label="Speak this message" onPress={()=>{void play();}}/>
      <Action secondary label="Stop audio" onPress={()=>{playRevision.current++;stopSpeech();}}/>
    </Panel>
    <View style={ui.row}>{ESSENTIAL_PHRASES.map(phrase=><View key={phrase.id} style={{width:'47%',gap:8,padding:8}}>
      <MaterialCommunityIcons name={phrase.icon} size={36} color={palette.accent} accessibilityElementsHidden importantForAccessibility="no"/>
      <Action secondary={selected.id!==phrase.id} label={phrase.text} onPress={()=>{playRevision.current++;stopSpeech();setSelected(phrase);setMessage('');}}/>
    </View>)}</View>
    {!!message&&<Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
    <Text style={ui.small}>{Object.keys(ready).length} of {ESSENTIAL_PHRASES.length} messages have downloaded audio. This pack supports English only. Check playback before relying on it offline.</Text>
    {profile?.audience==='child'?<Action secondary label="Grown-up • download communication audio" onPress={()=>router.push('/(app)/communication-download')}/>:<>
      <Action secondary label={busy?`Downloading ${count}/${ESSENTIAL_PHRASES.length}…`:'Download English audio while online'} disabled={busy} onPress={()=>{void prepare();}}/>
      {busy&&<Action secondary label="Cancel download" onPress={()=>download.current?.abort()}/>}
      <Text style={ui.small}>Downloading makes up to eight authenticated speech requests and uses device storage. Existing account limits apply.</Text>
      <Action secondary label="Open full communication tools" onPress={()=>router.push('/(app)/communication')}/>
    </>}
    <Action secondary label="Back to Today" onPress={()=>router.replace('/(app)/home')}/>
  </Page>;
}
