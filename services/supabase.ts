import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Using the same credentials from the admin .env
const supabaseUrl = 'https://prexabuidivzdrumcjho.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InByZXhhYnVpZGl2emRydW1jamhvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNDQ0MzcsImV4cCI6MjA5NDcyMDQzN30.iFAzjT-QoB2jGnkICqM69rSBZGXjDLwYHuuqny093rE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
