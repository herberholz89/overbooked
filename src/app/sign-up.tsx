import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { authErrorMessage } from '@/features/auth/authErrors';
import { signUp } from '@/features/auth/authService';
import { Field, formStyles, PrimaryButton, wallButton, wallStyles } from '@/features/auth/formParts';

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignUp() {
    setError(null);
    if (!name.trim()) {
      setError('Add your name so we know what to call you.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Type your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signUp(email, password, name.trim());
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={formStyles.screen}>
      <Text accessibilityRole="header" style={[formStyles.title, wallStyles.text]}>
        Create an account
      </Text>
      <Field tone="wall" label="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
      <Field
        tone="wall"
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        tone="wall"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={() => void handleSignUp()}
      />
      <PrimaryButton
        title={busy ? 'Creating account…' : 'Create account'}
        onPress={() => void handleSignUp()}
        disabled={busy}
        {...wallButton}
      />
      {error && <Text style={[formStyles.error, wallStyles.error]}>{error}</Text>}
      <View style={formStyles.row}>
        <Text style={wallStyles.text}>Already have an account? </Text>
        <Link href="/sign-in">
          <Text style={[wallStyles.text, { textDecorationLine: 'underline' }]}>Sign in</Text>
        </Link>
      </View>
    </View>
  );
}
