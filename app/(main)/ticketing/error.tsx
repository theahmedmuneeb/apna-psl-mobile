import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, RefreshCcw, Home, Info } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Page } from '@/components/ui/page';

export default function ErrorScreen() {
  const router = useRouter();
  const { message } = useLocalSearchParams<{ message: string }>();

  return (
    <Page edges={['bottom']} className="flex-1 bg-background px-6 pt-12">
      <View className="mb-10 items-center">
        <View className="bg-destructive/10 mb-6 h-24 w-24 items-center justify-center rounded-full">
          <Icon as={AlertTriangle} className="text-destructive size-12" />
        </View>
        <Text variant="h2" className="text-center">Booking Failed</Text>
        <Text className="text-muted-foreground mt-2 text-center text-base">
          Something went wrong while processing your ticket.
        </Text>
      </View>

      <View className="bg-destructive/5 border-destructive/20 mb-8 rounded-3xl border p-6">
        <Text className="text-destructive text-center text-sm font-medium">
          {message || 'An unexpected error occurred. Please try again later.'}
        </Text>
      </View>

      <View className="bg-primary/5 border-primary/20 flex-row gap-3 rounded-2xl border p-4 mb-8">
        <Icon as={Info} className="text-primary mt-0.5 size-4" />
        <Text className="text-primary/80 font-medium leading-5 text-xs">
          If the coin is deducted then the ticket will be added to wallet and wallet in next 2-5 mins.
        </Text>
      </View>

      <View className="mt-auto gap-4 pb-8">
        <Pressable
          onPress={() => router.back()}
          className="bg-primary shadow-primary/20 flex-row items-center justify-center gap-2 rounded-2xl py-4 shadow-lg">
          <Icon as={RefreshCcw} className="text-primary-foreground size-5" />
          <Text className="text-primary-foreground text-base font-sans-bold">Try Again</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(main)/(tabs)/home')}
          className="bg-muted flex-row items-center justify-center gap-2 rounded-2xl py-4">
          <Icon as={Home} className="text-muted-foreground size-5" />
          <Text className="text-muted-foreground text-base font-sans-bold">Go to Home</Text>
        </Pressable>
      </View>
    </Page>
  );
}
