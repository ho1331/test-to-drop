import { router } from 'expo-router';

import { RegisterForm } from '../../features/auth/RegisterForm';
import { useSessionStore } from '../../features/auth/sessionStore';
import { createApiClient } from '../../shared/api/client';
import { Screen } from '../../shared/components/Screen';

export default function RegisterScreen() {
  const setSession = useSessionStore((state) => state.setSession);
  const api = createApiClient();
  return (
    <Screen scroll>
      <RegisterForm
        onSubmit={async (values) => {
          const tokens = await api.request<{ access_token: string; refresh_token: string }>('/auth/register', {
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
