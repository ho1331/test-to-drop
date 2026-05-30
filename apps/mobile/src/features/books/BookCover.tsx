import { Image, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../../shared/theme/useAppTheme';
import { AppText } from '../../shared/components/AppText';

type Props = {
  title: string;
  imageUrl?: string | null;
  width: number;
  height: number;
};

export function BookCover({ title, imageUrl, width, height }: Props) {
  const { colors, radii } = useAppTheme();
  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{ width, height, borderRadius: radii.sm, backgroundColor: colors.border }}
        resizeMode="cover"
      />
    );
  }
  const initial = title.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      style={[
        styles.placeholder,
        {
          width,
          height,
          borderRadius: radii.sm,
          backgroundColor: colors.accentSoft,
          borderColor: colors.border,
        },
      ]}
    >
      <AppText variant="title" style={{ color: colors.accent, fontSize: width > 40 ? 24 : 18 }}>
        {initial}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
