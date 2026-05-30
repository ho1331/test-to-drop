import { Feather } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  footer?: ReactNode;
};

export function EmptyState({ icon = 'book-open', title, message, actionLabel, onAction, footer }: Props) {
  const { colors, radii, spacing } = useAppTheme();
  return (
    <View style={[styles.container, { paddingVertical: spacing.xxxl, gap: spacing.lg }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft, borderRadius: radii.full }]}>
        <Feather name={icon} size={28} color={colors.accent} />
      </View>
      <View style={[styles.copy, { gap: spacing.sm }]}>
        <AppText variant="title" style={{ textAlign: 'center' }}>
          {title}
        </AppText>
        <AppText variant="subtitle" style={{ textAlign: 'center' }}>
          {message}
        </AppText>
      </View>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="primary" /> : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 280,
  },
  iconWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    maxWidth: 280,
    alignItems: 'center',
  },
});
