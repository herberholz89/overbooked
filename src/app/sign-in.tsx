import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { authErrorMessage } from '@/features/auth/authErrors';
import { sendReset, signIn } from '@/features/auth/authService';
import { Field, formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError('Type your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Type your email above first, then tap "Forgot password?" again.');
      return;
    }
    try {
      await sendReset(email);
      setNotice('Check your email for a reset link.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  }

  return (
    <View style={formStyles.screen}>
      <Text style={formStyles.title}>Sign in</Text>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={() => void handleSignIn()}
      />
      <PrimaryButton title={busy ? 'Signing in…' : 'Sign in'} onPress={() => void handleSignIn()} disabled={busy} />
      <TextButton title="Forgot password?" onPress={() => void handleForgot()} />
      {error && <Text style={formStyles.error}>{error}</Text>}
      {notice && <Text style={formStyles.notice}>{notice}</Text>}
      <View style={formStyles.row}>
        <Text>New here? </Text>
        <Link href="/sign-up">
          <Text style={{ textDecorationLine: 'underline' }}>Create an account</Text>
        </Link>
      </View>
    </View>
  );
}
