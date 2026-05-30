import { useColorScheme } from 'react-native';

import { darkTheme, lightTheme } from './tokens';
import { createTypography } from './typography';
import { spacing, radii } from './spacing';

export function useAppTheme() {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkTheme : lightTheme;
  return {
    colors,
    spacing,
    radii,
    typography: createTypography(colors),
    isDark: scheme === 'dark',
  };
}

export type Theme = ReturnType<typeof useAppTheme>;
