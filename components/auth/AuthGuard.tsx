import React from 'react';
import { Redirect, useSegments } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';

/** Navigation policy only. Session restoration belongs exclusively to AuthBootstrap. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isReady, isAuthenticated, role, generation } = useAuthStore();
  const segments = useSegments();
  if (!isReady) return null;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (segments[0] === '(therapist)' && role !== 'therapist') return <Redirect href="/(app)/home" />;
  // Reset personal screen state on account changes without remounting the root
  // navigator or consuming an in-flight email callback a second time.
  return <React.Fragment key={generation}>{children}</React.Fragment>;
}
