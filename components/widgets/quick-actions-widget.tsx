import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import { SectionHeader } from './section-header';

type QuickAction = {
  id: string;
  label: string;
};

type QuickActionsWidgetProps = {
  actions: QuickAction[];
  onActionPress?: (action: QuickAction) => void;
};

export function QuickActionsWidget({ actions, onActionPress }: QuickActionsWidgetProps) {
  return (
    <View>
      <SectionHeader title="Quick Actions" />

      <Card className="py-4">
        <CardContent className="gap-3 px-4">
          {actions.map((action) => (
            <View key={action.id} className="w-full">
              <Button
                onPress={() => onActionPress?.(action)}
                variant="outline"
                className="w-full items-start justify-center rounded-lg px-3">
                <Text className="text-sm font-semibold" numberOfLines={1}>
                  {action.label}
                </Text>
              </Button>
            </View>
          ))}
        </CardContent>
      </Card>
    </View>
  );
}
