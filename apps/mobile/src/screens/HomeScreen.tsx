import { Pressable, Text, View } from 'react-native';
import { APP_NAME } from '@fitness/config';
import { useAuth } from '../context/auth-context';
import { authStyles as s } from './auth-styles';

export function HomeScreen({ onStartAssessment }: { onStartAssessment: () => void }) {
  const { session, signOut } = useAuth();
  const email = session?.user.email ?? '';

  return (
    <View style={s.container}>
      <Text style={s.title}>{APP_NAME}</Text>
      <Text style={s.subtitle}>Signed in as {email}.</Text>
      <Pressable style={s.button} onPress={onStartAssessment}>
        <Text style={s.buttonText}>Start / continue assessment</Text>
      </Pressable>
      <Pressable onPress={() => void signOut()}>
        <Text style={s.link}>Log out</Text>
      </Pressable>
    </View>
  );
}
