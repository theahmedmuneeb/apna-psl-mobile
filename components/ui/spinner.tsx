import { Loader2Icon } from 'lucide-react-native';
import * as React from 'react';
import { Animated, Easing } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

type SpinnerProps = Omit<React.ComponentProps<typeof Icon>, 'as'> & {
  duration?: number;
};

function Spinner({ className, duration = 900, ...props }: SpinnerProps) {
  const rotation = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    animation.start();
    return () => animation.stop();
  }, [duration, rotation]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View style={{ transform: [{ rotate: spin }] }}>
      <Icon
        as={Loader2Icon}
        className={cn('size-4', className)}
        accessibilityRole="progressbar"
        {...props}
      />
    </Animated.View>
  );
}

export { Spinner };
