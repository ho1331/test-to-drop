import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './AppText';

type Props = {
  kicker?: string;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
};

export function ScreenHeader({ kicker, title, subtitle, trailing }: Props) {
  const { spacing } = useAppTheme();
  return (
    <View style={[styles.header, { paddingTop: spacing.xxl, paddingBottom: spacing.lg, gap: spacing.sm }]}>
      <View style={styles.textBlock}>
        {kicker ? <AppText variant="kicker">{kicker}</AppText> : null}
        <AppText variant="display">{title}</AppText>
        {subtitle ? <AppText variant="subtitle">{subtitle}</AppText> : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  textBlock: {
    flex: 1,
    gap: 6,
  },
});
