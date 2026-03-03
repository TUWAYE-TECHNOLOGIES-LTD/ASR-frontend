import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 1. Add the Auth group so the Landing page can render */}
      <Stack.Screen name="(auth)" />
      
      {/* 2. Keep the App group for the main dashboard */}
      <Stack.Screen name="(app)" />
    </Stack>
  );
}