import { getSupabase } from '../lib/supabase';

/** Use the signed-in user's JWT; never ship a shared Modal or service-role key. */
export async function getBackendAccessToken(): Promise<string> {
  const client = getSupabase();
  if (!client) throw new Error('Speech services require a configured account.');
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new Error('Please sign in to use speech services.');
  }
  return data.session.access_token;
}

export async function backendAuthHeaders(): Promise<Record<string, string>> {
  return { Authorization: `Bearer ${await getBackendAccessToken()}` };
}
