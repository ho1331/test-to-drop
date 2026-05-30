import { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, PressableProps, StyleSheet, View, ViewStyle } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success';

type Props = PressableProps & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
};

export function Button({ label, variant = 'primary', loading, icon, style, disabled, ...rest }: Props) {
  const { colors, radii, spacing } = useAppTheme();
  const palette = {
    primary: { bg: colors.accent, text: colors.onAccent, border: colors.accent },
    secondary: { bg: colors.surface, text: colors.accent, border: colors.border },
    ghost: { bg: 'transparent', text: colors.accent, border: 'transparent' },
    success: { bg: colors.success, text: colors.onAccent, border: colors.success },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radii.md,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          opacity: pressed || disabled ? 0.82 : 1,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon}
          <AppText variant="bodyBold" style={{ color: palette.text }}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
