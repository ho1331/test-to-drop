import { PropsWithChildren } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
};

export function Input({ label, style, ...rest }: Props) {
  const { colors, radii, spacing } = useAppTheme();
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={{ marginBottom: spacing.xs }}>
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
            borderRadius: radii.md,
            color: colors.text,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 0 },
  input: {
    borderWidth: 1,
    fontSize: 15,
    fontFamily: 'DMSans_400Regular',
  },
});
