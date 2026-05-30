import { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';

type Props = PropsWithChildren<{ style?: ViewStyle; elevated?: boolean }>;

export function Card({ children, style, elevated }: Props) {
  const { colors, radii, spacing } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
          padding: spacing.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
});
