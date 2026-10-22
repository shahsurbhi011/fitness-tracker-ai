import { useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth } from '../context/auth-context';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { AssessmentWizardScreen } from '../screens/assessment/AssessmentWizardScreen';
import { authStyles as s } from '../screens/auth-styles';
import type { AppScreen, AuthScreen } from './types';

/** Authenticated app flow: switches between home and the assessment wizard. */
function AppFlow() {
  const [screen, setScreen] = useState<AppScreen>('home');
  if (screen === 'assessment') {
    return <AssessmentWizardScreen onExit={() => setScreen('home')} />;
  }
  return <HomeScreen onStartAssessment={() => setScreen('assessment')} />;
}

/**
 * Navigation guard (Packet 002 §26): authenticated users see the app screens;
 * everyone else sees the auth flow. Authorization remains server-authoritative.
 */
export function RootNavigator() {
  const { session, initializing } = useAuth();
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');

  if (initializing) {
    return (
      <View style={s.container}>
        <Text style={s.subtitle}>Loading…</Text>
      </View>
    );
  }

  if (session) {
    return <AppFlow />;
  }

  if (authScreen === 'register') {
    return <RegisterScreen onNavigate={setAuthScreen} />;
  }
  if (authScreen === 'reset') {
    return <ResetPasswordScreen onNavigate={setAuthScreen} />;
  }
  return <LoginScreen onNavigate={setAuthScreen} />;
}
