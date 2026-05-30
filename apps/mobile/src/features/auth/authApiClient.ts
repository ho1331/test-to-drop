import { createApiClient } from '../../shared/api/client';
import { useSessionStore } from './sessionStore';

type TokenPair = {
  access_token: string;
  refresh_token: string;
};

export function createAuthenticatedApiClient() {
  return createApiClient({
    getAccessToken: async () => useSessionStore.getState().accessToken,
    refreshSession: async () => {
      const refreshToken = useSessionStore.getState().refreshToken;
      if (!refreshToken) return null;
      try {
        const refreshClient = createApiClient();
        const tokens = await refreshClient.request<TokenPair>('/auth/refresh', {
          method: 'POST',
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        await useSessionStore.getState().setSession(tokens.access_token, tokens.refresh_token);
        return tokens.access_token;
      } catch {
        await useSessionStore.getState().logout();
        return null;
      }
    },
    onUnauthorized: async () => {
      await useSessionStore.getState().logout();
    },
  });
}
