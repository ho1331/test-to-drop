import { TextStyle } from 'react-native';

import { fontFamily } from './fonts';
import { AppTheme } from './tokens';

export function createTypography(theme: AppTheme) {
  return {
    kicker: {
      fontFamily: fontFamily.bodyBold,
      fontSize: 12,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      color: theme.accent,
    } satisfies TextStyle,
    display: {
      fontFamily: fontFamily.displayHeavy,
      fontSize: 34,
      lineHeight: 40,
      color: theme.text,
    } satisfies TextStyle,
    title: {
      fontFamily: fontFamily.display,
      fontSize: 22,
      lineHeight: 28,
      color: theme.text,
    } satisfies TextStyle,
    subtitle: {
      fontFamily: fontFamily.body,
      fontSize: 15,
      lineHeight: 22,
      color: theme.muted,
    } satisfies TextStyle,
    body: {
      fontFamily: fontFamily.body,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text,
    } satisfies TextStyle,
    bodyBold: {
      fontFamily: fontFamily.bodyBold,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text,
    } satisfies TextStyle,
    caption: {
      fontFamily: fontFamily.bodyMedium,
      fontSize: 13,
      lineHeight: 18,
      color: theme.muted,
    } satisfies TextStyle,
    label: {
      fontFamily: fontFamily.bodyBold,
      fontSize: 13,
      lineHeight: 18,
      color: theme.text,
    } satisfies TextStyle,
    stat: {
      fontFamily: fontFamily.displayHeavy,
      fontSize: 52,
      lineHeight: 56,
      color: theme.text,
    } satisfies TextStyle,
  };
}

export type Typography = ReturnType<typeof createTypography>;
