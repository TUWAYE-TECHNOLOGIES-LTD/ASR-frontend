import { useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    // @ts-ignore - Navigate to app group
    router.replace('/(app)/index');
  }, []);

  return null;
}
