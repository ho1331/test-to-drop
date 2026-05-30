import { router } from 'expo-router';

import { LoginForm } from '../../features/auth/LoginForm';
import { useSessionStore } from '../../features/auth/sessionStore';
import { createApiClient } from '../../shared/api/client';
import { Screen } from '../../shared/components/Screen';

export default function LoginScreen() {
  const setSession = useSessionStore((state) => state.setSession);
  const api = createApiClient();
  return (
    <Screen scroll>
      <LoginForm
        onSubmit={async (values) => {
          const tokens = await api.request<{ access_token: string; refresh_token: string }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(values),
          });
          await setSession(tokens.access_token, tokens.refresh_token);
          router.replace('/(tabs)');
        }}
      />
    </Screen>
  );
}
