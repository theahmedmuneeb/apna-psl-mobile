import { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';

type AuthPageLayoutProps = {
  title: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  children: ReactNode;
};

export function AuthPageLayout({
  title,
  subtitle,
  showBackButton = true,
  onBackPress,
  children,
}: AuthPageLayoutProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleDefaultBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(auth)');
  };

  return (
    <Page className="bg-background relative p-0" edges={['bottom']}>
      <View
        className="bg-primary h-1/4 max-h-64 overflow-hidden px-5 pb-6"
        style={{ paddingTop: insets.top }}>
        <View className="absolute -top-10 left-10 h-44 w-44 rounded-full bg-white/5" />
        <View className="absolute -top-16 -left-12 h-52 w-52 rounded-full bg-white/5" />
        <View className="absolute -top-8 -right-10 h-32 w-32 rounded-full bg-white/5" />

        {showBackButton ? (
          <Button
            variant="ghost"
            size="icon"
            onPress={onBackPress ?? handleDefaultBack}
            className="size-8">
            <Icon as={ArrowLeft} className="size-5 text-white" />
          </Button>
        ) : null}

        <View className="mt-auto gap-1">
          <Text variant="h3" className="text-white">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" className="text-white/80">
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {children}
    </Page>
  );
}