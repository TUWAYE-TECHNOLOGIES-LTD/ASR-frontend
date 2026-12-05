import { create } from 'zustand';
import { useAuthStore } from '../../../../store/auth.store';

type Recovery = { owner:string; generation:number; expiresAt:number };
export const useAuthFlowStore = create<{ email:string; recovery:Recovery|null; setEmail:(email:string)=>void; clear:()=>void }>(set => ({
  email:'',recovery:null,setEmail:email=>set({email}),clear:()=>set({email:'',recovery:null}),
}));
export function grantPasswordRecovery() {
  const {user,generation,isReady}=useAuthStore.getState();
  if (!user || !isReady) throw new Error('Verify your account before changing your password.');
  useAuthFlowStore.setState({recovery:{owner:user.id,generation,expiresAt:Date.now()+10*60000}});
}
export function assertPasswordRecovery() {
  const grant=useAuthFlowStore.getState().recovery;
  const account=useAuthStore.getState();
  if (!grant || !account.isReady || grant.owner!==account.user?.id || grant.generation!==account.generation || grant.expiresAt<=Date.now()) {
    throw new Error('Open a fresh password reset email on this device to continue.');
  }
  return grant;
}
