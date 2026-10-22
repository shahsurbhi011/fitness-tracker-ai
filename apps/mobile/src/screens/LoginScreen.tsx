import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/auth-context';
import { authStyles as s } from './auth-styles';
import type { AuthScreen } from '../navigation/types';

export function LoginScreen({ onNavigate }: { onNavigate: (screen: AuthScreen) => void }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit() {
    setError(null);
    setPending(true);
    const result = await signIn(email.trim(), password);
    if (result.error) setError('Invalid email or password.');
    setPending(false);
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>Sign in</Text>
      <Text style={s.subtitle}>Welcome back.</Text>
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
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Pressable
        style={[s.button, pending && s.buttonDisabled]}
        onPress={onSubmit}
        disabled={pending}
      >
        <Text style={s.buttonText}>{pending ? 'Signing in…' : 'Sign in'}</Text>
      </Pressable>
      <Pressable onPress={() => onNavigate('reset')}>
        <Text style={s.link}>Forgot password?</Text>
      </Pressable>
      <Pressable onPress={() => onNavigate('register')}>
        <Text style={s.link}>Create account</Text>
      </Pressable>
    </View>
  );
}
