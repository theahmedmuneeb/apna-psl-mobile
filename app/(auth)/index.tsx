import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { config } from '@/lib/config';
import { useRouter } from 'expo-router';
import { Page } from '@/components/ui/page';

const AnimatedView = Animated.createAnimatedComponent(View);

const AUTH_POINTS = ['Live Match Score Updates', 'Book Tickets', 'Stay Updated with Stories'];

export default function AuthScreen() {
  const router = useRouter();
  const onPressTerms = () => {};
  const onPressPrivacy = () => {};

  return (
    <Page edges={['top', 'bottom']}>
      <AnimatedView entering={FadeInUp.delay(100).duration(600).springify()} className="mb-2">
        <Text variant="h3" className="font-sans-bold text-center">
          Welcome to {config.app.name}
        </Text>
      </AnimatedView>

      <AnimatedView
        entering={FadeInUp.delay(200).duration(800).springify()}
        className="flex-1 justify-center px-2 pt-2">
        <View className="gap-4">
          {AUTH_POINTS.map((point, index) => (
            <Text key={point} className="text-foreground text-xl font-sans-bold leading-9">
              {index + 1}. {point}
            </Text>
          ))}
        </View>
      </AnimatedView>

      <View className="mt-auto gap-3 pb-2">
        <AnimatedView entering={FadeInDown.delay(600).duration(500).springify()}>
          <Button
            size="lg"
            onPress={() => {
              router.push('/(auth)/login');
            }}>
            <Text>Login</Text>
          </Button>
        </AnimatedView>

        {/* Sign Up Button */}
        <AnimatedView entering={FadeInDown.delay(700).duration(500).springify()}>
          <Button
            variant="outline"
            size="lg"
            onPress={() => {
              router.push('/(auth)/signup');
            }}>
            <Text>Sign Up</Text>
          </Button>
        </AnimatedView>

        {/* Terms and Privacy Policy */}
        <AnimatedView
          entering={FadeInDown.delay(800).duration(600).springify()}
          className="my-2 px-2">
          <Text className="text-muted-foreground text-center text-xs leading-relaxed">
            By continuing, you agree to our{' '}
            <Text className="text-primary text-xs underline" onPress={onPressTerms}>
              Terms of Service
            </Text>{' '}
            and{' '}
            <Text className="text-primary text-xs underline" onPress={onPressPrivacy}>
              Privacy Policy
            </Text>
          </Text>
        </AnimatedView>
      </View>
    </Page>
  );
}
