import { Feather } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Input } from '../../shared/components/Input';
import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';
import { validateRegistration } from './validation';

const VALUE_POINTS = [
  'Track planned books in a calm inbox',
  'Mark books complete and build your archive',
  'See streaks, charts, and your rank',
];

type Props = {
  onSubmit: (values: { email: string; password: string }) => Promise<void>;
};

export function RegisterForm({ onSubmit }: Props) {
  const { colors, spacing } = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const result = validateRegistration({ email, password });
    if (!result.valid) {
      setError(Object.values(result.errors)[0] ?? 'Invalid form');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(result.values);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.container, { gap: spacing.xl, paddingVertical: spacing.xxl }]}>
      <AppText variant="display">Create account</AppText>
      <View style={{ gap: spacing.md }}>
        {VALUE_POINTS.map((point) => (
          <View key={point} style={styles.bulletRow}>
            <View style={[styles.bulletIcon, { backgroundColor: colors.accentSoft }]}>
              <Feather name="check" size={14} color={colors.accent} />
            </View>
            <AppText variant="body" style={{ flex: 1 }}>
              {point}
            </AppText>
          </View>
        ))}
      </View>
      <Card elevated>
        <View style={{ gap: spacing.md }}>
          <Input label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Input label="Password" secureTextEntry value={password} onChangeText={setPassword} />
          <AppText variant="caption">Password must be at least 8 characters.</AppText>
          {error ? <AppText variant="caption" color={colors.error}>{error}</AppText> : null}
          <Button label="Create account" onPress={submit} loading={loading} />
        </View>
      </Card>
      <View style={styles.footer}>
        <AppText variant="caption">Already have an account? </AppText>
        <Link href="/(auth)/login">
          <AppText variant="bodyBold" style={{ color: colors.accent }}>
            Log in
          </AppText>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center' },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  bulletIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
