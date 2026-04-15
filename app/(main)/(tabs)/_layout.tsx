import PhCricketIcon from '@/components/icons/ph/cricket';
import PhCricketFillIcon from '@/components/icons/ph/cricket-fill';
import PhHouseIcon from '@/components/icons/ph/house';
import PhHouseFillIcon from '@/components/icons/ph/house-fill';
import PhStorefrontIcon from '@/components/icons/ph/storefront';
import PhStorefrontFillIcon from '@/components/icons/ph/storefront-fill';
import PhTicketIcon from '@/components/icons/ph/ticket';
import PhTicketFillIcon from '@/components/icons/ph/ticket-fill';
import PhTrophyIcon from '@/components/icons/ph/trophy';
import PhTrophyFillIcon from '@/components/icons/ph/trophy-fill';
import PhUserCircleIcon from '@/components/icons/ph/user-circle';
import PhUserCircleFillIcon from '@/components/icons/ph/user-circle-fill';
import { Page } from '@/components/ui/page';
import { THEME } from '@/lib/theme';
import { Tabs } from 'expo-router';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgProps } from 'react-native-svg';
import { useUniwind } from 'uniwind';

type TabScreen = {
  name: string;
  title: string;
  icon: {
    focused: (props: Omit<SvgProps, 'xml'>) => ReactElement;
    unfocused: (props: Omit<SvgProps, 'xml'>) => ReactElement;
  };
};

function TabIcon({
  icon,
  focused,
}: {
  icon: {
    focused?: (props: Omit<SvgProps, 'xml'>) => ReactElement;
    unfocused: (props: Omit<SvgProps, 'xml'>) => ReactElement;
  };
  focused: boolean;
}) {
  const ICON_SIZE = 22;
  const { theme } = useUniwind();
  const resolvedTheme = theme === 'dark' ? 'dark' : 'light';
  const colors = THEME[resolvedTheme];

  const IconComponent = focused && icon.focused ? icon.focused : icon.unfocused;
  const iconColor = focused ? colors.accentForeground : colors.mutedForeground;

  return (
    <View
      className={`items-center justify-center rounded-full px-5 py-2 ${focused ? 'bg-secondary' : ''}`}>
      {IconComponent({
        width: ICON_SIZE,
        height: ICON_SIZE,
        color: iconColor,
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { theme } = useUniwind();
  const resolvedTheme = theme === 'dark' ? 'dark' : 'light';
  const colors = THEME[resolvedTheme];

  const tabScreens: TabScreen[] = [
    {
      name: 'home',
      title: 'Home',
      icon: {
        focused: PhHouseFillIcon,
        unfocused: PhHouseIcon,
      },
    },
    {
      name: 'matches',
      title: 'Matches',
      icon: {
        focused: PhCricketFillIcon,
        unfocused: PhCricketIcon,
      },
    },
    {
      name: 'tickets',
      title: 'Tickets',
      icon: {
        focused: PhTicketFillIcon,
        unfocused: PhTicketIcon,
      },
    },
    {
      name: 'market',
      title: 'Market',
      icon: {
        focused: PhStorefrontFillIcon,
        unfocused: PhStorefrontIcon,
      },
    },
    {
      name: 'profile',
      title: 'Profile',
      icon: {
        focused: PhUserCircleFillIcon,
        unfocused: PhUserCircleIcon,
      },
    },
  ];

  return (
    <GestureHandlerRootView className="flex-1">
      <Page edges={['top', 'bottom']} className="bg-background flex-1 p-0">
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarPosition: 'bottom',
            tabBarStyle: {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingTop: 10,
              paddingBottom: 10,
              height: 80,
            },
            tabBarActiveTintColor: colors.accentForeground,
            tabBarInactiveTintColor: colors.mutedForeground,
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '600',
              fontFamily: 'GoogleSans_600SemiBold',
              marginTop: 2,
            },
          }}>
          {tabScreens.map((screen) => (
            <Tabs.Screen
              key={screen.name}
              name={screen.name}
              options={{
                title: screen.title,
                tabBarIcon: ({ focused }) => <TabIcon icon={screen.icon} focused={focused} />,
              }}
            />
          ))}
        </Tabs>
      </Page>
    </GestureHandlerRootView>
  );
}
