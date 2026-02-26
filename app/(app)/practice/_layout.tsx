import { Stack } from 'expo-router';

export default function PracticeLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Practice Hub' }} />
      <Stack.Screen name="sound" options={{ title: 'Sound Practice' }} />
      <Stack.Screen name="word" options={{ title: 'Word Practice' }} />
      <Stack.Screen name="sentence" options={{ title: 'Sentence Practice' }} />
      <Stack.Screen name="breathing" options={{ title: 'Breathing Exercise' }} />
      <Stack.Screen name="voice" options={{ title: 'Voice Recording' }} />
    </Stack>
  );
}
