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
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
