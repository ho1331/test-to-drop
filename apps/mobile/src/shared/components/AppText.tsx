import { Text, TextProps, TextStyle } from 'react-native';

import { Typography } from '../theme/typography';
import { useAppTheme } from '../theme/useAppTheme';

type Variant = keyof Typography;

type Props = TextProps & {
  variant?: Variant;
  color?: string;
};

export function AppText({ variant = 'body', style, color, ...rest }: Props) {
  const { typography } = useAppTheme();
  return <Text {...rest} style={[typography[variant], color ? { color } : null, style as TextStyle]} />;
}
