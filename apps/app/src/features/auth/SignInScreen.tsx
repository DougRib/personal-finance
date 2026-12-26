import { PASSWORD_MIN, type AuthResult } from '@mywallet/contracts';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { api, ApiError, connection } from '../../lib/api';
import { APP_NAME } from '../../lib/config';
import { saveServerUrl, useSession } from '../../lib/session';
import { Aurora } from '../../ui/Aurora';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Glass } from '../../ui/Glass';
import { Icon } from '../../ui/Icon';
import { Appear } from '../../ui/motion';
import { radius, space, useTheme } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export function SignInScreen() {
  const session = useSession();
  const { colors } = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [server, setServer] = useState(connection.serverUrl);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';

  async function submit() {
    if (register && !name.trim()) return setError('Diga como podemos te chamar.');
    if (register && password.length < PASSWORD_MIN) return setError(`A senha precisa ter ${PASSWORD_MIN} caracteres ou mais.`);
    setBusy(true);
    setError(null);
    try {
      if (Platform.OS !== 'web') await saveServerUrl(server);
      const result = await api<AuthResult>(`/auth/${mode}`, {
        method: 'POST',
        body: { email, password, ...(register ? { name } : {}), ...(needsCode && code ? { code } : {}) },
      });
      await session.signIn(result);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'totp_required') setNeedsCode(true);
      setError(e instanceof ApiError ? (e.code === 'invalid' ? 'Confira o e-mail e a senha.' : e.message) : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Aurora animate>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Appear style={styles.brand}>
            <LinearGradient colors={colors.gradient as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mark}>
              <Icon name="wallet" size={30} tone="onAccent" />
            </LinearGradient>
            <Txt variant="hero">{APP_NAME}</Txt>
            <Txt tone="muted">Seu dinheiro claro, mês a mês.</Txt>
          </Appear>
          <Appear order={2} style={styles.card}>
            <Glass style={styles.form}>
              <Txt variant="heading">{register ? 'Crie seu acesso' : 'Entre na sua conta'}</Txt>
              {register ? (
                <Field label="Como podemos te chamar?" value={name} onChangeText={setName} autoComplete="name" maxLength={60} />
              ) : null}
              <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
              <Field
                label={register ? `Senha (${PASSWORD_MIN} caracteres ou mais)` : 'Senha'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoComplete={register ? 'new-password' : 'current-password'}
                onSubmitEditing={submit}
              />
              {needsCode ? <Field label="Código do autenticador" value={code} onChangeText={setCode} autoCapitalize="none" onSubmitEditing={submit} /> : null}
              {Platform.OS !== 'web' ? (
                <Field label="Endereço do servidor" value={server} onChangeText={setServer} autoCapitalize="none" keyboardType="url" />
              ) : null}
              {error ? <Txt tone="late" accessibilityRole="alert">{error}</Txt> : null}
              <View style={styles.actions}>
                <Button label={register ? 'Criar acesso' : 'Entrar'} onPress={submit} busy={busy} />
                <Button
                  variant="plain"
                  label={register ? 'Já tenho acesso' : 'Primeiro uso: criar acesso'}
                  onPress={() => {
                    setMode(register ? 'login' : 'register');
                    setError(null);
                    setNeedsCode(false);
                  }}
                />
              </View>
            </Glass>
          </Appear>
        </ScrollView>
      </KeyboardAvoidingView>
    </Aurora>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: space.xl, gap: space.xl },
  brand: { alignItems: 'center', gap: space.xs },
  mark: { width: 64, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  card: { width: '100%', maxWidth: 400 },
  form: { padding: space.xl, gap: space.lg },
  actions: { gap: space.xs },
});
