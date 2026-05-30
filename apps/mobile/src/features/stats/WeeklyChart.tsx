import { StyleSheet, View } from 'react-native';

import { TimelineBucket } from './statsApi';
import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';

type Props = {
  buckets: TimelineBucket[];
};

export function WeeklyChart({ buckets }: Props) {
  const { colors, spacing, radii } = useAppTheme();
  const recent = buckets.slice(-7);
  const max = Math.max(1, ...recent.map((bucket) => bucket.count));

  if (recent.length === 0) {
    return <AppText variant="caption">Complete books to see weekly activity.</AppText>;
  }

  return (
    <View style={[styles.chart, { gap: spacing.sm }]}>
      {recent.map((bucket) => {
        const barHeight = Math.max(6, (bucket.count / max) * 88);
        const label = bucket.bucket.includes('W') ? bucket.bucket.slice(-2) : bucket.bucket.slice(-2);
        return (
          <View key={bucket.bucket} style={styles.barColumn}>
            <AppText variant="caption" style={{ color: colors.text }}>
              {bucket.count}
            </AppText>
            <View
              style={[
                styles.bar,
                {
                  height: barHeight,
                  backgroundColor: colors.accent,
                  borderRadius: radii.sm,
                },
              ]}
            />
            <AppText variant="caption">{label}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 132,
    paddingTop: 8,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    height: '100%',
  },
  bar: {
    width: '72%',
    maxHeight: 88,
  },
});
