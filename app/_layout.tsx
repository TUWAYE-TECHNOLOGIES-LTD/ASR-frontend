import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as KeepAwake from 'expo-keep-awake';
import { AuthBootstrap } from '../components/auth/AuthBootstrap';
import { LanguageProvider } from '../contexts/LanguageContext';
import { warmupASR } from '../services/asr.service';

// Safely intercept keepAwake promises so audio/speech native modules don't trigger unhandled rejections in Expo Go
try {
  if (KeepAwake && typeof KeepAwake.activateKeepAwakeAsync === 'function') {
    const originalActivate = KeepAwake.activateKeepAwakeAsync;
    Object.defineProperty(KeepAwake, 'activateKeepAwakeAsync', {
      value: function (...args: any[]) {
        return originalActivate(...args).catch((err: any) => {
          console.warn('[KeepAwake] Handled activation exception:', err?.message || err);
        });
      },
      writable: true,
      configurable: true,
    });
  }
} catch {
  // Ignore keep awake patch errors
}

export default function RootLayout() {
  useEffect(() => {
    warmupASR();
  }, []);

  return (
    <LanguageProvider>
      <AuthBootstrap>
        <Stack
          screenOptions={{ headerShown: false }}
          initialRouteName="index"
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack>
      </AuthBootstrap>
    </LanguageProvider>
  );
}
