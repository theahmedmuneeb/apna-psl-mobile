import { Link, Stack, useSegments } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View>
        <Text>This screen doesn't exist.</Text>

        <Link href="/(app)">
          <Text>Go to home screen!</Text>
        </Link>

        <Text>Current Screen: </Text>
        <Text>{JSON.stringify(useSegments())}</Text>
      </View>
    </>
  );
}
