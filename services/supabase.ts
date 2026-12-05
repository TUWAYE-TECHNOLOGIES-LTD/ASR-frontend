import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';

/** Compatibility facade: delegates to the ONE environment-configured client.
 * Throws an actionable error on use when unconfigured; never targets a hardcoded project.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, property) {
    const client = getSupabase();
    if (!client) throw new Error('Supabase is not configured for this environment.');
    const value = Reflect.get(client, property);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
