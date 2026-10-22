import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/auth-context';
import { authStyles as s } from './auth-styles';
import type { AuthScreen } from '../navigation/types';

export function RegisterScreen({ onNavigate }: { onNavigate: (screen: AuthScreen) => void }) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState(false);

  async function onSubmit() {
    setError(null);
    setPending(true);
    const result = await signUp(email.trim(), password);
    if (result.error) {
      setError(result.error);
    } else if (result.verificationRequired) {
      setVerifyNotice(true);
    }
    // On success with an active session, the auth state change switches screens.
    setPending(false);
  }

  if (verifyNotice) {
    return (
      <View style={s.container}>
        <Text style={s.title}>Check your email</Text>
        <Text style={s.subtitle}>
          We sent a verification link to {email}. Verify your address, then sign in.
        </Text>
        <Pressable style={s.button} onPress={() => onNavigate('login')}>
          <Text style={s.buttonText}>Back to sign in</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>Create account</Text>
      <Text style={s.subtitle}>Start your fitness journey.</Text>
      <View style={s.field}>
        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      </View>
      <View style={s.field}>
        <Text style={s.label}>Password</Text>
        <TextInput style={s.input} secureTextEntry value={password} onChangeText={setPassword} />
        <Text style={s.link}>At least 12 characters.</Text>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Pressable
        style={[s.button, pending && s.buttonDisabled]}
        onPress={onSubmit}
        disabled={pending}
      >
        <Text style={s.buttonText}>{pending ? 'Creating account…' : 'Create account'}</Text>
      </Pressable>
      <Pressable onPress={() => onNavigate('login')}>
        <Text style={s.link}>Already have an account? Sign in</Text>
      </Pressable>
    </View>
  );
}
