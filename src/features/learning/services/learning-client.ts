import { captureAccount } from '../../../../services/account-storage';
import { getSupabase } from '../../../../lib/supabase';
/** Pin each request to the captured actor. The SDK must never substitute a
 * later account's JWT while an earlier actor's mutation is awaiting dispatch. */
export async function learningClient() {
 const account=captureAccount(),client=getSupabase();if(!client)throw new Error('Account services unavailable.');
 const {data,error}=await client.auth.getSession();account.assertCurrent();
 if(error||data.session?.user.id!==account.owner||!data.session.access_token)throw new Error('Please sign in again.');
 return {account,client,authorization:`Bearer ${data.session.access_token}`};
}
