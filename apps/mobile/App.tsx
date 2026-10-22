import { StatusBar } from 'expo-status-bar';
import { Providers } from './src/components/providers';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <Providers>
      <RootNavigator />
      <StatusBar style="auto" />
    </Providers>
  );
}
