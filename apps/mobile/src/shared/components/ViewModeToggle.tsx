import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { BookViewMode } from '../preferences/viewModeStore';
import { useAppTheme } from '../theme/useAppTheme';

type Props = {
  value: BookViewMode;
  onChange: (mode: BookViewMode) => void;
};

export function ViewModeToggle({ value, onChange }: Props) {
  const { colors, radii } = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.md }]}>
      {(['list', 'grid'] as const).map((mode) => {
        const active = value === mode;
        return (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(mode)}
            style={[styles.option, active ? { backgroundColor: colors.accent } : null, { borderRadius: radii.sm }]}
          >
            <Feather name={mode === 'list' ? 'list' : 'grid'} size={16} color={active ? colors.onAccent : colors.muted} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  option: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
