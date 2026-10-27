import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ESSENTIAL_PHRASES } from '../model/core-phrases';
import { newRecordId } from '../../../../utils/identifiers';
type Items=Partial<Record<typeof ESSENTIAL_PHRASES[number]['id'],string>>;
const MANIFEST='tuwaye:public:fixed-core-english:v1';
/** Only fixed, non-personal English messages may enter this device-wide pack. */
export const publicCoreDirectory=()=>FileSystem.documentDirectory?`${FileSystem.documentDirectory}public_core_english_v1/`:null;
export function isPublicCoreUri(uri:string) {
  const root=publicCoreDirectory();if(!root||!uri.startsWith(root))return false;
  const name=uri.slice(root.length);
  return /^(hello|yes|no|water|help|break|wait|thanks)-[a-f0-9-]{36}\.wav$/.test(name);
}
export async function readPublicCorePack():Promise<Items> {
  const root=publicCoreDirectory();if(!root)return {};
  const raw=await AsyncStorage.getItem(MANIFEST);if(!raw)return {};
  const manifest=JSON.parse(raw);
  const items:Items={};
  if(manifest.version!==1)return items;
  for(const phrase of ESSENTIAL_PHRASES) {
    const uri=manifest.items?.[phrase.id];
    if(typeof uri==='string'&&isPublicCoreUri(uri)) {
      const audio=await FileSystem.getInfoAsync(uri);if(audio.exists&&!audio.isDirectory&&audio.size>0)items[phrase.id]=uri;
    }
  }
  return items;
}
export async function publishPublicCorePack(source:Items,assertCurrent:()=>void) {
  const root=publicCoreDirectory();if(!root)throw new Error('Installed app required.');
  const previous=await readPublicCorePack().catch(()=>({} as Items)),created:string[]=[],items:Items={};let committed=false;
  try {
    assertCurrent();await FileSystem.makeDirectoryAsync(root,{intermediates:true});
    for(const phrase of ESSENTIAL_PHRASES) {
      assertCurrent();const from=source[phrase.id];if(!from)throw new Error('Incomplete public pack.');
      const uri=`${root}${phrase.id}-${newRecordId()}.wav`;created.push(uri);await FileSystem.copyAsync({from,to:uri});items[phrase.id]=uri;
    }
    assertCurrent();
    // Manifest is replaced only when all fixed messages were copied. No account
    // identifiers, personal text or user-provided speech are published here.
    await AsyncStorage.setItem(MANIFEST,JSON.stringify({version:1,items}));committed=true;
    for(const uri of Object.values(previous))if(isPublicCoreUri(uri))await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>undefined);
  } finally {if(!committed)await Promise.all(created.map(uri=>FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>undefined)));}
}
export async function removePublicCorePack(assertCurrent:()=>void) {
  const pack=await readPublicCorePack();
  for(const uri of Object.values(pack)){assertCurrent();if(isPublicCoreUri(uri))await FileSystem.deleteAsync(uri,{idempotent:true});}
  assertCurrent();await AsyncStorage.removeItem(MANIFEST);
}
