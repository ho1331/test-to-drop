import { useSessionStore } from '../auth/sessionStore';
import { createApiClient } from '../../shared/api/client';

export function createAuthenticatedApiClient() {
  return createApiClient({
    getAccessToken: async () => useSessionStore.getState().accessToken,
    refreshSession: async () => {
      const currentRefresh = useSessionStore.getState().refreshToken;
      if (!currentRefresh) return null;
      try {
        const tokens = await createApiClient().request<{ access_token: string; refresh_token: string }>('/auth/refresh', {
          method: 'POST',
          body: JSON.stringify({ refresh_token: currentRefresh }),
        });
        await useSessionStore.getState().setSession(tokens.access_token, tokens.refresh_token);
        return tokens.access_token;
      } catch {
        await useSessionStore.getState().logout();
        return null;
      }
    },
    onUnauthorized: () => useSessionStore.getState().logout(),
  });
}

export type StatsSummary = {
  total_books_read: number;
  weekly_books_read: number;
  monthly_books_read: number;
  yearly_books_read: number;
  reading_streak_days: number;
};

export type TimelineBucket = { bucket: string; count: number };

export type LeaderboardEntry = {
  user_id: string;
  user_label: string;
  total_books_read: number;
  rank: number;
};

export async function fetchStatsDashboard() {
  const api = createAuthenticatedApiClient();
  const [summary, timeline, rank] = await Promise.all([
    api.request<StatsSummary>('/stats/summary'),
    api.request<TimelineBucket[]>('/stats/timeline?bucket=week'),
    api.request<LeaderboardEntry>('/leaderboard/me'),
  ]);
  return { summary, timeline, rank };
}
