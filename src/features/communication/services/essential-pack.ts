import * as FileSystem from 'expo-file-system/legacy';
import { accountStorage } from '../../../../services/account-storage';
import { synthesizeSpeech } from '../../../../services/tts.service';
import { SPEECH_POLICY } from '../../../../services/speech-policy';
import { newAttemptId } from '../../../../services/practice-attempts.repository';

import { ESSENTIAL_PHRASES } from '../model/core-phrases';
import { publishPublicCorePack } from './public-core';
export { ESSENTIAL_PHRASES } from '../model/core-phrases';

type PhraseId=typeof ESSENTIAL_PHRASES[number]['id'];
type Pack={version:1;voiceVersion:string;items:Partial<Record<PhraseId,string>>};
const KEY='essential_english_pack_v1';
const downloads=new Set<string>();
function directory(owner:string) {
  if(!FileSystem.documentDirectory)throw new Error('Downloads require a supported installed app.');
  return `${FileSystem.documentDirectory}essential_english_v1/${encodeURIComponent(owner)}/`;
}
/** Durable downloaded files are separate from the disposable TTS cache. */
export async function inspectEssentialPack() {
  const storage=accountStorage(),raw=await storage.getItem(KEY);
  const pack:Pack|null=raw?JSON.parse(raw):null;
  const ready:Partial<Record<PhraseId,string>>={};
  if(pack?.version===1 && pack.items) {
    const root=directory(storage.owner);
    for(const phrase of ESSENTIAL_PHRASES) {
      const uri=pack.items[phrase.id];
      if(typeof uri==='string' && uri.startsWith(root) && !uri.slice(root.length).includes('/') && !uri.includes('..')) {
        const info=await FileSystem.getInfoAsync(uri);storage.assertCurrent();
        if(info.exists && !info.isDirectory && info.size>0)ready[phrase.id]=uri;
      }
    }
  }
  storage.assertCurrent();return {ready,updateAvailable:!!pack&&pack.voiceVersion!==SPEECH_POLICY.voiceVersion};
}
export async function downloadEssentialPack(signal:AbortSignal,onProgress:(count:number)=>void) {
  const storage=accountStorage(),root=directory(storage.owner),created:string[]=[];
  if(downloads.has(storage.owner))throw new Error('This pack is already being prepared.');
  downloads.add(storage.owner);
  let committed=false;
  const current=()=>{storage.assertCurrent();if(signal.aborted)throw new Error('Download cancelled.');};
  try {
    const oldRaw=await storage.getItem(KEY);let old:Pack|null=null;
    try {old=oldRaw?JSON.parse(oldRaw):null;}catch{/* A corrupt disposable manifest can be replaced by a complete download. */}
    current();await FileSystem.makeDirectoryAsync(root,{intermediates:true});current();
    const items:Pack['items']={};let bytes=0;
    for(const phrase of ESSENTIAL_PHRASES) {
      current();const result=await synthesizeSpeech(phrase.text,'en',{scope:'exercise',signal});current();
      const info=await FileSystem.getInfoAsync(result.uri);current();
      if(!info.exists || info.isDirectory || !info.size || info.size>2*1024*1024)throw new Error('Invalid downloaded audio.');
      bytes+=info.size;if(bytes>8*1024*1024)throw new Error('Audio pack exceeds its storage budget.');
      const uri=`${root}${phrase.id}-${newAttemptId()}.wav`;created.push(uri);
      await FileSystem.copyAsync({from:result.uri,to:uri});current();
      items[phrase.id]=uri;onProgress(Object.keys(items).length);
    }
    current();await storage.setItem(KEY,JSON.stringify({version:1,voiceVersion:SPEECH_POLICY.voiceVersion,items} satisfies Pack));committed=true;
    await publishPublicCorePack(items,current);
    // Never remove the existing working pack until the new manifest is saved.
    for(const uri of Object.values(old?.items??{})) {
      if(typeof uri==='string' && uri.startsWith(root) && !uri.slice(root.length).includes('/') && !uri.includes('..')) {
        await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>undefined);
      }
    }
  } finally {
    downloads.delete(storage.owner);
    if(!committed)await Promise.all(created.map(uri=>FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>undefined)));
  }
}
export async function removeEssentialPack() {
  const storage=accountStorage(),root=directory(storage.owner);
  if(downloads.has(storage.owner))throw new Error('Cancel the active download first.');
  const raw=await storage.getItem(KEY);if(!raw)return;
  const pack:Pack=JSON.parse(raw);
  for(const uri of Object.values(pack.items??{})) {
    storage.assertCurrent();
    if(typeof uri==='string'&&uri.startsWith(root)&&!uri.slice(root.length).includes('/')&&!uri.includes('..'))await FileSystem.deleteAsync(uri,{idempotent:true});
  }
  await storage.removeItem(KEY);
}
