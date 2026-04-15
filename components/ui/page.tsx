import { cn } from '@/lib/utils';
import { ScrollView, View, Platform } from 'react-native';
import { type Edge, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native';

export const Page = ({
  children,
  className,
  edges,
  scrollable = false,
}: {
  children: React.ReactNode;
  className?: string;
  edges?: Edge[];
  scrollable?: boolean;
}) => {
  const insets = useSafeAreaInsets();
  const classes = cn('bg-background flex-1 p-5', className);
  const scrollClasses = cn('bg-background flex-1', className);
  const shouldApplySafeArea = Boolean(edges?.length);

  const content = scrollable ? (
    <ScrollView
      className={scrollClasses}
      contentContainerStyle={{ flexGrow: 1 }}
      scrollEventThrottle={16}
      alwaysBounceVertical={false}
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive">
      {children}
    </ScrollView>
  ) : (
    <View className={classes}>{children}</View>
  );

  const pageContent = scrollable ? (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}>
      {content}
    </KeyboardAvoidingView>
  ) : (
    content
  );

  if (!shouldApplySafeArea) return pageContent;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={edges}>
      {pageContent}
    </SafeAreaView>
  );
};
