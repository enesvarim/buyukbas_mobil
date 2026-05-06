import '@/lib/patchHistoryApi'; // ← expo-router yüklenmeden ÖNCE History API'yi patch'le
import { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { COLORS } from '@/constants/Colors';

function RouteGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (isLoading || !navigationState?.key) return;

    const inTabsGroup = segments[0] === '(tabs)';
    const inLogin = segments[0] === 'login';
    const inRegister = segments[0] === 'register';
    const isIndex = segments.length === 0 || segments[0] === 'index';

    const navigateSafely = (path: any) => {
      if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        requestAnimationFrame(() => setTimeout(() => router.replace(path), 0));
      } else {
        setTimeout(() => router.replace(path), 0);
      }
    };

    if (!isAuthenticated && (inTabsGroup || isIndex)) {
      navigateSafely('/login');
    } else if (isAuthenticated && (inLogin || inRegister || isIndex)) {
      navigateSafely('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments, navigationState?.key]);

  return (
    <View style={styles.container}>
      {/* 
        ÖNEMLİ: Expo Router'da Stack gibi navigation elementleri unmount edilmemelidir. 
        Eğer isLoading anında children yerine ActivityIndicator dönersek, state kaybolur 
        ve router.replace sırasında History.pushState null hatası atar. 
        Çözüm: children'ı her zaman render et, yükleniyorsa üzerine overlay koy.
      */}
      {children}
      
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
});

export const unstable_settings = {
  // Ensure that reloading on `/hayvans` keeps a back button present and
  // stops the router from generating a detached memory history on Web.
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RouteGuard>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </RouteGuard>
    </AuthProvider>
  );
}
