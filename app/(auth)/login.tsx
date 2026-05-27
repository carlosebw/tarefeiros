import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signIn } from '@/src/services/auth';

const schema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
});

type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit({ email, password }: FormData) {
    setAuthError(null);
    try {
      await signIn(email, password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao fazer login.');
    }
  }

  const HERO_BG = theme.dark ? '#1F0F3F' : '#7C3AED';

  return (
    <View style={[styles.root, { backgroundColor: HERO_BG }]}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
          <View style={styles.iconRing}>
            <MaterialCommunityIcons name="home-heart" size={52} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>Tarefeiro</Text>
          <Text style={styles.tagline}>Organize a casa em família</Text>
        </View>

        {/* ── Form card ────────────────────────────────────────────────────── */}
        <ScrollView
          style={[styles.card, { backgroundColor: theme.colors.surface }]}
          contentContainerStyle={[styles.cardContent, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.cardHandle} />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="E-mail"
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="off"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={!!errors.email}
                style={styles.input}
                left={<TextInput.Icon icon="email-outline" />}
              />
            )}
          />
          {errors.email ? (
            <Text style={[styles.fieldErr, { color: theme.colors.error }]}>
              {errors.email.message}
            </Text>
          ) : null}

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Senha"
                mode="outlined"
                secureTextEntry={!showPassword}
                autoComplete="off"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={!!errors.password}
                style={styles.input}
                left={<TextInput.Icon icon="lock-outline" />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    onPress={() => setShowPassword((v) => !v)}
                  />
                }
              />
            )}
          />
          {errors.password ? (
            <Text style={[styles.fieldErr, { color: theme.colors.error }]}>
              {errors.password.message}
            </Text>
          ) : null}

          {authError ? (
            <Text style={[styles.authErr, { color: theme.colors.error }]}>
              {authError}
            </Text>
          ) : null}

          <Button
            mode="contained"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            disabled={isSubmitting}
            style={styles.submitBtn}
            contentStyle={styles.submitContent}
            labelStyle={styles.submitLabel}
          >
            Entrar
          </Button>

          <View style={styles.footer}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Não tem uma conta?
            </Text>
            <Link href="/(auth)/signup" asChild>
              <Button
                mode="text"
                compact
                textColor={theme.colors.primary}
                labelStyle={styles.footerLink}
              >
                Cadastre-se
              </Button>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  kav: { flex: 1 },

  hero: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 36,
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  appName: {
    fontSize: 38,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.3,
  },

  card: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  cardContent: {
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  cardHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128,128,128,0.25)',
    alignSelf: 'center',
    marginBottom: 28,
  },

  input: { marginBottom: 4 },
  fieldErr: { fontSize: 12, marginLeft: 4, marginBottom: 8 },
  authErr: { textAlign: 'center', fontSize: 13, marginTop: 4, marginBottom: 8 },

  submitBtn: {
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 12,
  },
  submitContent: { paddingVertical: 6 },
  submitLabel: { fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  footerLink: { fontWeight: '600', fontSize: 13 },
});
