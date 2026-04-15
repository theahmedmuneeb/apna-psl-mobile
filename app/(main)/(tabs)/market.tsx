import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { LucideClock } from 'lucide-react-native';
import { View } from 'react-native';

export default function FantasyTabScreen() {
  return (
    <View className="bg-background flex-1 items-center justify-center px-6">
      <View className="items-center gap-3">
        <Icon as={LucideClock} size={36} />
        <Text className="text-muted-foreground text-center text-base">Coming Soon</Text>
      </View>
    </View>
  );
}
