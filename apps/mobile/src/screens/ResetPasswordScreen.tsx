import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/auth-context';
import { authStyles as s } from './auth-styles';
import type { AuthScreen } from '../navigation/types';

export function ResetPasswordScreen({ onNavigate }: { onNavigate: (screen: AuthScreen) => void }) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit() {
    setPending(true);
    await resetPassword(email.trim());
    setSent(true); // Always confirm (no account enumeration).
    setPending(false);
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>Reset password</Text>
      <Text style={s.subtitle}>
        {sent
          ? 'If an account exists for that email, a reset link has been sent.'
          : 'Enter your email and we will send a reset link.'}
      </Text>
      {!sent ? (
        <>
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
          <Pressable
            style={[s.button, pending && s.buttonDisabled]}
            onPress={onSubmit}
            disabled={pending}
          >
            <Text style={s.buttonText}>{pending ? 'Sending…' : 'Send reset link'}</Text>
          </Pressable>
        </>
      ) : null}
      <Pressable onPress={() => onNavigate('login')}>
        <Text style={s.link}>Back to sign in</Text>
      </Pressable>
    </View>
  );
}
