import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';

type ScreenHeaderProps = {
  title: string;
  rightAction?: React.ReactNode;
};

export function ScreenHeader({ title, rightAction }: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View className="border-border/60 border-b px-5 py-3">
      <View className="flex-row items-center justify-between">
        <Button
          onPress={() => router.back()}
          variant="outline"
          size="icon"
          className="rounded-full">
          <Icon as={ArrowLeft} className="size-4" />
        </Button>

        <View className="mx-2 flex-1 items-center justify-center">
          <Text className="text-base font-semibold" numberOfLines={1} ellipsizeMode="tail">
            {title}
          </Text>
        </View>

        <View className="h-10 w-10">
          {rightAction ? rightAction : null}
        </View>
      </View>
    </View>
  );
}
