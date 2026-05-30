import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { WeeklyChart } from '../../features/stats/WeeklyChart';
import { useStatsDashboard } from '../../features/stats/useStatsDashboard';
import { AppText } from '../../shared/components/AppText';
import { Card } from '../../shared/components/Card';
import { Screen } from '../../shared/components/Screen';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { useAppTheme } from '../../shared/theme/useAppTheme';

export default function StatsScreen() {
  const { colors, spacing } = useAppTheme();
  const { summary, timeline, rank, loading, error } = useStatsDashboard();

  if (loading && !summary) {
    return (
      <Screen>
        <ActivityIndicator color={colors.accent} style={{ marginTop: 48 }} />
      </Screen>
    );
  }

  return (
    <Screen scroll scrollProps={{ showsVerticalScrollIndicator: false }}>
      <ScreenHeader title="Statistics" subtitle="Your reading dashboard" />
      <Card elevated style={{ marginBottom: spacing.lg, gap: spacing.sm }}>
        <AppText variant="kicker">Books completed</AppText>
        <AppText variant="stat">{summary?.total_books_read ?? 0}</AppText>
        <View style={styles.heroMeta}>
          <View style={[styles.chip, { backgroundColor: colors.accentSoft }]}>
            <AppText variant="bodyBold">{summary?.reading_streak_days ?? 0}-day streak</AppText>
          </View>
          <View style={[styles.chip, { backgroundColor: colors.successSoft }]}>
            <AppText variant="bodyBold" style={{ color: colors.success }}>
              {summary?.monthly_books_read ?? 0} this month
            </AppText>
          </View>
        </View>
      </Card>

      <Card style={{ marginBottom: spacing.lg, gap: spacing.md }}>
        <AppText variant="title">Weekly activity</AppText>
        <WeeklyChart buckets={timeline} />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <AppText variant="title">Your rank</AppText>
        {error ? (
          <AppText variant="caption" color={colors.error}>{error}</AppText>
        ) : (
          <>
            <AppText variant="stat">#{rank?.rank ?? 1}</AppText>
            <AppText variant="subtitle">
              {rank?.total_books_read ?? 0} books read · {rank?.user_label ?? 'Reader'}
            </AppText>
          </>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
