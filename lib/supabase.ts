import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
    IS_SUPABASE_CONFIGURED,
    SUPABASE_ANON_KEY,
    SUPABASE_URL,
} from "../constants/config";
// URL polyfill only needed on native — web has built-in URL support
if (typeof window === "undefined" || !("URL" in window)) {
  require("react-native-url-polyfill/auto");
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!IS_SUPABASE_CONFIGURED) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: {
        // Every auth/profile/content request has a finite deadline. Preserve caller
        // cancellation without depending on AbortSignal.any on older phones.
        fetch: async (input, options = {}) => {
          const controller = new AbortController();
          const cancel = () => controller.abort();
          options.signal?.addEventListener('abort', cancel);
          if (options.signal?.aborted) cancel();
          const timer = setTimeout(cancel, 20000);
          try { return await fetch(input, { ...options, signal: controller.signal }); }
          finally { clearTimeout(timer); options.signal?.removeEventListener('abort', cancel); }
        },
      },
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        flowType: 'pkce',
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
