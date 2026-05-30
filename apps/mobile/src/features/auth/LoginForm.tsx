import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Input } from '../../shared/components/Input';
import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';
import { validateLogin } from './validation';

type Props = {
  onSubmit: (values: { email: string; password: string }) => Promise<void>;
};

export function LoginForm({ onSubmit }: Props) {
  const { colors, spacing } = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const result = validateLogin({ email, password });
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
    <View style={[styles.container, { gap: spacing.xl }]}>
      <View style={[styles.brandBlock, { gap: spacing.sm }]}>
        <AppText variant="display" style={{ textAlign: 'center' }}>
          BookHunter
        </AppText>
        <AppText variant="subtitle" style={{ textAlign: 'center' }}>
          Track what you plan to read
        </AppText>
      </View>
      <Card elevated>
        <View style={{ gap: spacing.md }}>
          <AppText variant="title">Log in</AppText>
          <Input label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Input label="Password" secureTextEntry value={password} onChangeText={setPassword} />
          {error ? <AppText variant="caption" color={colors.error}>{error}</AppText> : null}
          <Button label="Log in" onPress={submit} loading={loading} />
        </View>
      </Card>
      <View style={styles.footer}>
        <AppText variant="caption">Don&apos;t have an account? </AppText>
        <Link href="/(auth)/register">
          <AppText variant="bodyBold" style={{ color: colors.accent }}>
            Sign up
          </AppText>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  brandBlock: { alignItems: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
