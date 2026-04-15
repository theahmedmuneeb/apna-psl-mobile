import { View, Pressable, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Calendar,
  MapPin,
  Armchair,
  ArrowRight,
  Home,
  ShieldCheck,
} from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Page } from '@/components/ui/page';

export default function SuccessScreen() {
  const router = useRouter();
  const { matchName, enclosureName, seats, date } = useLocalSearchParams<{
    matchName: string;
    enclosureName: string;
    seats: string;
    date: string;
  }>();

  return (
    <Page edges={['top', 'bottom']} className="bg-background flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="py-8"
        showsVerticalScrollIndicator={false}>
        <View className="mb-10 items-center">
          <View className="bg-primary/10 mb-6 h-24 w-24 items-center justify-center rounded-full">
            <Icon as={Check} className="text-primary size-12" />
          </View>
          <Text variant="h2" className="text-center">
            Ticket Booked!
          </Text>
          <Text className="text-muted-foreground mt-2 text-center text-base">
            Your transaction was successful. Your matches are secured.
          </Text>
        </View>

        <View className="bg-card border-border mb-8 overflow-hidden rounded-4xl border">
          <View className="bg-primary/5 border-border flex-row items-center justify-between border-b border-dashed p-6">
            <View>
              <Text className="text-muted-foreground mb-1 text-[10px] font-sans-bold tracking-widest uppercase">
                Match Event
              </Text>
              <Text className="text-xl font-sans-bold">{matchName}</Text>
            </View>
            <View className="items-end">
              <Text className="text-muted-foreground mb-1 text-[10px] font-sans-bold tracking-widest uppercase">
                Date
              </Text>
              <Text className="text-base font-sans-bold">{date}</Text>
            </View>
          </View>

          <View className="gap-6 p-6">
            <View>
              <Text className="text-muted-foreground mb-2 text-[10px] font-sans-bold tracking-widest uppercase">
                Enclosure
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="bg-primary/10 rounded-xl p-2">
                  <Icon as={MapPin} className="text-primary size-4" />
                </View>
                <Text className="text-lg font-sans-bold">{enclosureName}</Text>
              </View>
            </View>

            <View>
              <Text className="text-muted-foreground mb-2 text-[10px] font-sans-bold tracking-widest uppercase">
                Seats
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="bg-primary/10 rounded-xl p-2">
                  <Icon as={Armchair} className="text-primary size-4" />
                </View>
                <Text className="text-lg font-sans-bold">{seats}</Text>
              </View>
            </View>

            <View>
              <Text className="text-muted-foreground mb-2 text-[10px] font-sans-bold tracking-widest uppercase">
                Verification Status
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="rounded-xl bg-emerald-500/10 p-2">
                  <Icon as={ShieldCheck} className="size-4 text-emerald-500" />
                </View>
                <View className="rounded-full bg-emerald-500/10 px-3 py-1">
                  <Text className="text-xs font-black text-emerald-600 uppercase">
                    CONFIRMED ON CHAIN
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="gap-4 pb-12">
          <Pressable
            onPress={() => router.push('/(main)/(tabs)/tickets')}
            className="bg-primary shadow-primary/20 flex-row items-center justify-center gap-2 rounded-2xl py-4 shadow-lg">
            <Text className="text-primary-foreground text-base font-sans-bold">View My Tickets</Text>
            <Icon as={ArrowRight} className="text-primary-foreground size-5" />
          </Pressable>

          <Pressable
            onPress={() => router.push('/(main)/(tabs)/home')}
            className="bg-muted flex-row items-center justify-center gap-2 rounded-2xl py-4">
            <Icon as={Home} className="text-muted-foreground size-5" />
            <Text className="text-muted-foreground text-base font-sans-bold">Go to Home</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Page>
  );
}
