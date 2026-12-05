import React, { useCallback, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Action, ui } from '../../learning/components/LearningUI';
import { DashboardPage, DashboardPanel as Panel, SectionHeading } from '../../learning/components/DashboardPage';
import { ESSENTIAL_PHRASES } from '../model/core-phrases';
import { readPublicCorePack } from '../services/public-core';
import { playPublicCoreAudio, stopSpeech } from '../../../../utils/tts';
export default function PublicCommunicationCard() {
  const router=useRouter(),alive=useRef(true),playRevision=useRef(0);
  const [selected,setSelected]=useState<typeof ESSENTIAL_PHRASES[number]>(ESSENTIAL_PHRASES[0]);
  const [message,setMessage]=useState('');
  const [pack,setPack]=useState<Record<string,string>|null>(null),[audioState,setAudioState]=useState<'idle'|'loading'|'playing'>('idle');
  const cancelPlayback=useCallback(()=>{playRevision.current++;stopSpeech();if(alive.current)setAudioState('idle');},[]);
  useFocusEffect(useCallback(()=>{
    alive.current=true;
    void readPublicCorePack().then(value=>{if(alive.current)setPack(value);}).catch(()=>{if(alive.current){setPack({});setMessage('Downloaded audio could not be checked. You can still show this card.');}});
    const listener=AppState.addEventListener('change',state=>{if(state!=='active')cancelPlayback();});
    return ()=>{alive.current=false;listener.remove();cancelPlayback();};
  },[cancelPlayback]));
  const play=async()=>{
    cancelPlayback();const ticket=playRevision.current;
    const current=()=>alive.current&&ticket===playRevision.current;
    setMessage('');setAudioState('loading');
    try {
      const latest=await readPublicCorePack();if(!current())return;setPack(latest);const uri=latest[selected.id];
      if(!uri){setAudioState('idle');setMessage('Audio is not downloaded. Show this message card instead. A managing adult can prepare audio after signing in.');return;}
      await playPublicCoreAudio(uri,{
        onPlaying:()=>{if(current())setAudioState('playing');},
        onDone:()=>{if(current())setAudioState('idle');},
      });
    } catch {if(current()){setAudioState('idle');setMessage('Audio could not play. Your message card is still available.');}}
  };
  const ready=!!pack?.[selected.id];
  return <DashboardPage title="Communication card" icon="message-text-outline" eyebrow="MY WORDS, MY CHOICE" headline="I want to say…" description="Show a message anytime. Downloaded English audio works offline too." badges={['English',`${Object.keys(pack??{}).length}/${ESSENTIAL_PHRASES.length} audio messages ready`]}>
    <Panel><Text style={ui.eyebrow}>YOUR MESSAGE</Text><MaterialCommunityIcons name={selected.icon} size={36} color="#0284C7"/><Text style={[ui.title,{fontSize:30}]} accessibilityLiveRegion="polite">{selected.text}</Text>
      <Action disabled={!ready||audioState!=='idle'} label={!pack?'Checking audio…':!ready?'Audio not downloaded':audioState==='loading'?'Opening audio…':audioState==='playing'?'Playing message…':'Speak downloaded audio'} onPress={()=>{void play();}}/>
      {audioState!=='idle'&&<Action secondary label="Stop audio" onPress={cancelPlayback}/>}
      {!!message&&<Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
      {!!pack&&!ready&&<><Text style={ui.small}>You can show this message now. Download its model audio while signed in before using speech offline.</Text><Action secondary label="Set up offline audio" onPress={()=>router.push('/(app)/communication-download')}/></>}
    </Panel>
    <SectionHeading icon="view-grid-outline" title="Choose a message"/>
    <View style={ui.row}>{ESSENTIAL_PHRASES.map(phrase=><View key={phrase.id} style={{flexGrow:1,flexBasis:'45%',gap:8,padding:12,borderRadius:16,backgroundColor:'#fff',borderWidth:1,borderColor:'#E2E8F0'}}><MaterialCommunityIcons name={phrase.icon} size={25} color="#0284C7"/><Action secondary={selected.id!==phrase.id} label={phrase.text} onPress={()=>{cancelPlayback();setSelected(phrase);setMessage('');}}/></View>)}</View>
    <Text style={ui.small}>Only these fixed phrases are available here. Personal messages, recordings and account details stay private. Audio requires a completed download on this device. This card does not place an emergency call.</Text>
    <Action secondary label="Return to the app" onPress={()=>router.replace('/')}/>
  </DashboardPage>;
}
