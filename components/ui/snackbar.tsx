import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { View } from 'react-native';
import { Snackbar as PaperSnackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SnackbarVariant = 'default' | 'success' | 'destructive';

type SnackbarProps = Omit<React.ComponentProps<typeof PaperSnackbar>, 'children' | 'action'> & {
  message: string;
  actionLabel?: string;
  onActionPress?: () => void;
  variant?: SnackbarVariant;
  containerClassName?: string;
};

const VARIANT_STYLES: Record<SnackbarVariant, { bg: string; text: string; action: string }> = {
  default: {
    bg: '#18181b',
    text: '#fafafa',
    action: '#e4e4e7',
  },
  success: {
    bg: '#166534',
    text: '#f0fdf4',
    action: '#bbf7d0',
  },
  destructive: {
    bg: '#991b1b',
    text: '#fee2e2',
    action: '#fecaca',
  },
};

function Snackbar({
  message,
  actionLabel,
  onActionPress,
  variant = 'default',
  containerClassName,
  style,
  ...props
}: SnackbarProps) {
  const insets = useSafeAreaInsets();
  const colors = VARIANT_STYLES[variant];

  return (
    <View
      className={cn('absolute right-0 bottom-0 left-0 z-50 w-full', containerClassName)}
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      pointerEvents="box-none">
      <PaperSnackbar
        style={[
          {
            width: '100%',
            marginHorizontal: 0,
            marginVertical: 0,
            borderRadius: 0,
            backgroundColor: colors.bg,
          },
          style,
        ]}
        action={
          actionLabel
            ? {
                label: actionLabel,
                onPress: onActionPress ?? (() => {}),
                textColor: colors.action,
              }
            : undefined
        }
        {...props}>
        <Text className="text-sm font-medium" style={{ color: colors.text }}>
          {message}
        </Text>
      </PaperSnackbar>
    </View>
  );
}

export { Snackbar };
export type { SnackbarProps, SnackbarVariant };