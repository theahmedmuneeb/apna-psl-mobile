import { Stack } from 'expo-router';

export default function MainLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="match/[id]" />
      <Stack.Screen name="player/[id]" />
      <Stack.Screen name="story/[id]" />
    </Stack>
  );
}
