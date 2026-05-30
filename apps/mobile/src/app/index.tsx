import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useSessionStore } from '../features/auth/sessionStore';
import { useAppTheme } from '../shared/theme/useAppTheme';

export default function Index() {
  const { accessToken, hydrated } = useSessionStore();
  const { colors } = useAppTheme();

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (accessToken) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
