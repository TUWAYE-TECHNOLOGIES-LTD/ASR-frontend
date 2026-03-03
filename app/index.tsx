// FILE: app/index.tsx
import { Redirect } from 'expo-router';

export default function Index() {
  // We use "as any" only if the red underline persists 
  // after running 'npx expo start'.
  // But normally, this exact string works:
  return <Redirect href="/(app)/therapy" />;
}