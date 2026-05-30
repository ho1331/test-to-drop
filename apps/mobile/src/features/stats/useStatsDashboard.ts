import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useBooksStore } from '../books/booksStore';
import { fetchStatsDashboard, LeaderboardEntry, StatsSummary, TimelineBucket } from './statsApi';

export function useStatsDashboard() {
  const revision = useBooksStore((state) => state.revision);
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [timeline, setTimeline] = useState<TimelineBucket[]>([]);
  const [rank, setRank] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchStatsDashboard();
      setSummary(data.summary);
      setTimeline(data.timeline);
      setRank(data.rank);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load, revision]),
  );

  return { summary, timeline, rank, loading, error, reload: load };
}
