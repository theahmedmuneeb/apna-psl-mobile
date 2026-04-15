import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import * as AvatarPrimitive from '@rn-primitives/avatar';
import { Platform } from 'react-native';

function Avatar({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Root>) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative flex size-10 shrink-0 overflow-hidden rounded-full',
        Platform.select({ web: 'select-none' }),
        className
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return <AvatarPrimitive.Image className={cn('aspect-square size-full', className)} {...props} />;
}

function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      className={cn('bg-secondary flex size-full items-center justify-center rounded-full', className)}
      {...props}
    />
  );
}

function AvatarTextFallback({ children }: { children: string }) {
  return <Text className="text-[11px] font-semibold">{children}</Text>;
}

export { Avatar, AvatarFallback, AvatarImage, AvatarTextFallback };
