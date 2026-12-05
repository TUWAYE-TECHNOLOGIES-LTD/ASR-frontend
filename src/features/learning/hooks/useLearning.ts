import { useEffect, useState } from 'react';
import { captureAccount } from '../../../../services/account-storage';
import { loadLearningProfile, restoreLearningProfile, subscribeLearning } from '../services/learning.repository';
import type { LearningProfile } from '../model/learning';

export function useLearning(restoreAccount=false) {
  const [profile,setProfile]=useState<LearningProfile|null>(null);
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true,readRevision=0,restoring=restoreAccount;const account=captureAccount();
    const load=()=>{
      const ticket=++readRevision;
      void (restoring?restoreLearningProfile():loadLearningProfile()).then(value=>{account.assertCurrent();if(active&&ticket===readRevision){restoring=false;setProfile(previous=>JSON.stringify(previous)===JSON.stringify(value)?previous:value);setError('');}})
        .catch(()=>{if(active&&ticket===readRevision)setError('Preferences could not be loaded. Please retry.');});
    };
    // Restoration writes notify subscribers. Do not start another restoration
    // from our own merge or let a local default overtake the cloud result.
    load();const unsubscribe=subscribeLearning(()=>{if(!restoring)load();});
    return ()=>{active=false;unsubscribe();};
  },[revision,restoreAccount]);
  return {profile,error,retry:()=>setRevision(n=>n+1)};
}
