export const lightTheme = {
  background: '#F7F3EC',
  surface: '#FFFDF8',
  surfaceElevated: '#FFFFFF',
  text: '#211D1A',
  muted: '#766C63',
  border: '#E3D8CC',
  accent: '#7B3F2A',
  accentSoft: '#F0E4DA',
  success: '#2F6B4F',
  successSoft: '#E4F0EA',
  error: '#A33A2A',
  onAccent: '#FFFDF8',
  tabInactive: '#9A8E84',
  overlay: 'rgba(33, 29, 26, 0.04)',
};

export const darkTheme = {
  background: '#15120F',
  surface: '#211D1A',
  surfaceElevated: '#2A2520',
  text: '#F7F3EC',
  muted: '#B9AA9C',
  border: '#3A332D',
  accent: '#D99A73',
  accentSoft: '#3A2A22',
  success: '#8BC6A4',
  successSoft: '#1E2E26',
  error: '#E08A7A',
  onAccent: '#211D1A',
  tabInactive: '#7A7068',
  overlay: 'rgba(247, 243, 236, 0.06)',
};

export type AppTheme = typeof lightTheme;
