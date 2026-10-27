import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';
/** Retained deep link: personal setup now belongs to the authenticated learner. */
export default function LegacySetupRedirect() {
  const signedIn=useAuthStore(state=>state.isAuthenticated);
  return <Redirect href={signedIn?'/(app)/intake':'/(auth)/signup'}/>;
}
