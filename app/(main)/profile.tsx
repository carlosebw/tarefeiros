import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Button, SegmentedButtons, Divider, useTheme } from 'react-native-paper';

import { useAuthStore } from '@/src/stores/authStore';
import { useThemeStore, type ThemeMode } from '@/src/stores/themeStore';
import { signOut } from '@/src/services/auth';

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const { mode, setMode } = useThemeStore();

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Header = avatar card */}
      <View style={[styles.avatarCard, { backgroundColor: theme.colors.primaryContainer }]}>
        <View style={[styles.avatarCircle, { backgroundColor: theme.colors.primary }]}>
          <Text style={[styles.initials, { color: theme.colors.onPrimary }]}>{initials}</Text>
        </View>
        <Text
          variant="headlineSmall"
          style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700', marginBottom: 4 }}
        >
          {user?.name ?? '—'}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onPrimaryContainer, opacity: 0.8 }}>
          {user?.email ?? '—'}
        </Text>
      </View>

      {/* Appearance section */}
      <View style={[styles.section, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
          Aparência
        </Text>
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => setMode(v as ThemeMode)}
          buttons={[
            { value: 'light', label: 'Claro', icon: 'weather-sunny' },
            { value: 'system', label: 'Sistema', icon: 'theme-light-dark' },
            { value: 'dark', label: 'Escuro', icon: 'weather-night' },
          ]}
        />
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
          {mode === 'system'
            ? 'Segue o tema do sistema operacional.'
            : mode === 'dark'
              ? 'Tema escuro sempre ativo.'
              : 'Tema claro sempre ativo.'}
        </Text>
      </View>

      <Divider style={styles.divider} />

      <Button
        mode="contained"
        onPress={signOut}
        buttonColor={theme.colors.error}
        textColor={theme.colors.onError}
        icon="logout"
        style={styles.signOutButton}
      >
        Sair da conta
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  avatarCard: {
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  initials: { fontSize: 32, fontWeight: '700' },
  section: { borderRadius: 16, padding: 16, marginBottom: 12 },
  sectionTitle: { marginBottom: 12, fontWeight: '600' },
  divider: { marginVertical: 8 },
  signOutButton: { marginTop: 8 },
});
