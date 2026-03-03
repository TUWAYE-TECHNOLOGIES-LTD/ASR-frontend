import { Redirect } from 'expo-router';

export default function Index() {
  // Directs the user to the landing page in app/(auth)/index.tsx
  return <Redirect href={"/(auth)/" as any} />;
}