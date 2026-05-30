import { Feather } from '@expo/vector-icons';
import { Tabs, Redirect } from 'expo-router';
import { ColorValue, useColorScheme } from 'react-native';

import { useSessionStore } from '../../features/auth/sessionStore';
import { darkTheme, lightTheme } from '../../shared/theme/tokens';
import { fontFamily } from '../../shared/theme/fonts';

function tabIcon(name: keyof typeof Feather.glyphMap) {
  return ({ color, size }: { color: ColorValue; size: number }) => (
    <Feather name={name} size={size} color={String(color)} />
  );
}

export default function TabsLayout() {
  const { accessToken, hydrated } = useSessionStore();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkTheme : lightTheme;

  if (hydrated && !accessToken) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily.bodyMedium,
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Plan', tabBarIcon: tabIcon('book-open') }} />
      <Tabs.Screen name="completed" options={{ title: 'Completed', tabBarIcon: tabIcon('check-circle') }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: tabIcon('bar-chart-2') }} />
    </Tabs>
  );
}
