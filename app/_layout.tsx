// FILE: app/_layout.tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* This name must match your folder name (app) */}
      <Stack.Screen name="(app)" />
    </Stack>
  );
}