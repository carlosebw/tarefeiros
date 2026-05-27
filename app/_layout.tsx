import '../global.css';

import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MD3LightTheme, MD3DarkTheme, PaperProvider } from 'react-native-paper';

import { auth } from '@/src/services/firebase';
import { getUser } from '@/src/services/auth';
import { getFamily } from '@/src/services/families';
import { registerExpoPushToken } from '@/src/services/notifications';
import { useAuthStore } from '@/src/stores/authStore';
import { useFamilyStore } from '@/src/stores/familyStore';
import { useThemeStore } from '@/src/stores/themeStore';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 1000 * 60 * 5 },
  },
});

const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#7C3AED',
    onPrimary: '#FFFFFF',
    primaryContainer: '#EDE9FE',
    onPrimaryContainer: '#2E1065',
    secondary: '#A855F7',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#F3E8FF',
    onSecondaryContainer: '#3B0764',
    error: '#DC2626',
    onError: '#FFFFFF',
    errorContainer: '#FEE2E2',
    onErrorContainer: '#7F1D1D',
    background: '#FAFAFA',
    onBackground: '#18181B',
    surface: '#FFFFFF',
    onSurface: '#18181B',
    surfaceVariant: '#F3F0FF',
    onSurfaceVariant: '#6B7280',
    outline: '#A78BFA',
    outlineVariant: '#DDD6FE',
    inverseSurface: '#27272A',
    inverseOnSurface: '#F4F4F5',
    inversePrimary: '#A78BFA',
  },
};

const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#A78BFA',
    onPrimary: '#0F0F11',
    primaryContainer: '#4C1D95',
    onPrimaryContainer: '#EDE9FE',
    secondary: '#C084FC',
    onSecondary: '#0F0F11',
    secondaryContainer: '#581C87',
    onSecondaryContainer: '#F3E8FF',
    error: '#F87171',
    onError: '#0F0F11',
    errorContainer: '#7F1D1D',
    onErrorContainer: '#FEE2E2',
    background: '#0F0F11',
    onBackground: '#F4F4F5',
    surface: '#1C1C1F',
    onSurface: '#F4F4F5',
    surfaceVariant: '#27272A',
    onSurfaceVariant: '#A1A1AA',
    outline: '#7C3AED',
    outlineVariant: '#3F3F46',
    inverseSurface: '#F4F4F5',
    inverseOnSurface: '#18181B',
    inversePrimary: '#7C3AED',
  },
};

function AuthGate() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const { setUser, setLoading } = useAuthStore.getState();
      const { setFamily } = useFamilyStore.getState();
      try {
        if (firebaseUser) {
          const userData = await getUser(firebaseUser.uid);
          setUser(userData);
          if (userData?.familyId) {
            const familyData = await getFamily(userData.familyId);
            if (familyData) setFamily(familyData);
          }
          registerExpoPushToken(firebaseUser.uid).catch(() => {});
        } else {
          setUser(null);
          setFamily(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
        await SplashScreen.hideAsync();
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';

    if (!user && !inAuth) {
      router.replace('/(auth)/login');
    } else if (user && !user.familyId && !inOnboarding) {
      router.replace('/(onboarding)/create-family');
    } else if (user?.familyId && (inAuth || inOnboarding)) {
      router.replace('/(main)');
    }
  }, [user, isLoading, segments, router]);

  return <Slot />;
}

export default function RootLayout() {
  const systemColorScheme = useColorScheme();
  const { mode, loadFromDisk } = useThemeStore();

  useEffect(() => {
    loadFromDisk();
  }, []);

  const resolvedScheme = mode === 'system' ? systemColorScheme : mode;
  const theme = resolvedScheme === 'dark' ? darkTheme : lightTheme;

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={theme}>
        <AuthGate />
      </PaperProvider>
    </QueryClientProvider>
  );
}
