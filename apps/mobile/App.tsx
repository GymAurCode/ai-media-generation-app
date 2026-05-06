import 'react-native-gesture-handler';
import { useEffect, useMemo, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthContext, type AuthState } from './src/state/auth/AuthContext';
import { authStorage } from './src/state/auth/authStorage';
import { AuthScreen } from './src/screens/auth/AuthScreen';
import { MainTabs } from './src/screens/tabs/MainTabs';
import { api } from './src/api/api';
import { Colors } from './src/theme';

type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Dark navigation theme
const DarkNavTheme = {
  dark: true,
  colors: {
    primary: Colors.purpleLight,
    background: Colors.bg,
    card: Colors.bg,
    text: Colors.textPrimary,
    border: Colors.border,
    notification: Colors.purple,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' as const },
    medium: { fontFamily: 'System', fontWeight: '500' as const },
    bold: { fontFamily: 'System', fontWeight: '700' as const },
    heavy: { fontFamily: 'System', fontWeight: '900' as const },
  },
};

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(Colors.bg);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const stored = await authStorage.get();
      if (!stored?.refreshToken) {
        if (alive) setAuth({ status: 'signed_out' });
        return;
      }
      try {
        const refreshed = await api.refresh(stored.refreshToken);
        await authStorage.set({ refreshToken: refreshed.refreshToken, accessToken: refreshed.accessToken });
        const me = await api.getMe(refreshed.accessToken);
        if (alive) {
          setAuth({
            status: 'signed_in',
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken,
            user: me.user,
          });
        }
      } catch {
        await authStorage.clear();
        if (alive) setAuth({ status: 'signed_out' });
      }
    })();
    return () => { alive = false; };
  }, []);

  const ctx = useMemo(() => ({ auth, setAuth }), [auth]);

  if (auth.status === 'loading') {
    // Splash is handled inside AuthScreen; show nothing while checking tokens
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthContext.Provider value={ctx}>
          <NavigationContainer theme={DarkNavTheme}>
            <StatusBar style="light" />
            <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
              {auth.status === 'signed_in' ? (
                <Stack.Screen name="Main" component={MainTabs} />
              ) : (
                <Stack.Screen name="Auth" component={AuthScreen} />
              )}
            </Stack.Navigator>
          </NavigationContainer>
        </AuthContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
