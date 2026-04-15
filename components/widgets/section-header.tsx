import { Text } from '@/components/ui/text';
import { Pressable, View } from 'react-native';
import { Button } from '../ui/button';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
}: SectionHeaderProps) {
  return (
    <View className="mb-3 flex-row items-end justify-between">
      <View className="shrink pr-3">
        <Text className="text-base font-semibold tracking-tight">{title}</Text>
        {subtitle ? <Text className="text-muted-foreground mt-1 text-xs">{subtitle}</Text> : null}
      </View>

      {actionLabel ? (
        <Button onPress={onActionPress} variant="secondary" className="rounded-full px-3 py-1.5 h-auto">
          <Text className="text-secondary-foreground text-xs font-semibold">{actionLabel}</Text>
        </Button>
      ) : null}
    </View>
  );
}
