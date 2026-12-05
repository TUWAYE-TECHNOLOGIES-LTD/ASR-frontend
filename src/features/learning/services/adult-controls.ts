import { create } from 'zustand';
import { captureAccount } from '../../../../services/account-storage';
import { getSupabase } from '../../../../lib/supabase';
import { useAuthStore } from '../../../../store/auth.store';
type Grant={owner:string;generation:number;expiresAt:number};
export const useAdultControls=create<{grant:Grant|null;clear:()=>void}>(set=>({grant:null,clear:()=>set({grant:null})}));
export function adultControlsAvailable() {
  const grant=useAdultControls.getState().grant,state=useAuthStore.getState();
  return !!grant && state.isReady && grant.owner===state.user?.id && grant.generation===state.generation && grant.expiresAt>Date.now();
}
/** A UI access check, not proof of age, guardianship or clinical authorization. */
export async function unlockAdultControls(password:string) {
  const account=captureAccount(),client=getSupabase(),email=useAuthStore.getState().user?.email;
  if(!client || !email || !password)throw new Error('Enter the account password to continue.');
  const {data,error}=await client.auth.signInWithPassword({email,password});
  account.assertCurrent();
  if(error || data.user?.id!==account.owner)throw new Error('The account password could not be verified.');
  useAdultControls.setState({grant:{owner:account.owner,generation:account.generation,expiresAt:Date.now()+5*60000}});
}
