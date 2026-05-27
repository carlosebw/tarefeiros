import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signUp } from '@/src/services/auth';
import { useAuthStore } from '@/src/stores/authStore';

const schema = z
  .object({
    name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
    email: z.string().email('E-mail inválido'),
    password: z.string().min(6, 'Mínimo de 6 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não conferem',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export default function SignupScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const setUser = useAuthStore((s) => s.setUser);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit({ name, email, password }: FormData) {
    setAuthError(null);
    try {
      const user = await signUp(name, email, password);
      setUser(user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao criar conta.');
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
        <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <View style={styles.iconRing}>
            <MaterialCommunityIcons name="home-heart" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>Criar conta</Text>
          <Text style={styles.tagline}>Junte-se à sua família no Tarefeiro</Text>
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
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Nome"
                mode="outlined"
                autoCapitalize="words"
                autoComplete="off"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={!!errors.name}
                style={styles.input}
                left={<TextInput.Icon icon="account-outline" />}
              />
            )}
          />
          {errors.name ? (
            <Text style={[styles.fieldErr, { color: theme.colors.error }]}>
              {errors.name.message}
            </Text>
          ) : null}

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

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Confirmar senha"
                mode="outlined"
                secureTextEntry={!showConfirm}
                autoComplete="off"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={!!errors.confirmPassword}
                style={styles.input}
                left={<TextInput.Icon icon="lock-check-outline" />}
                right={
                  <TextInput.Icon
                    icon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    onPress={() => setShowConfirm((v) => !v)}
                  />
                }
              />
            )}
          />
          {errors.confirmPassword ? (
            <Text style={[styles.fieldErr, { color: theme.colors.error }]}>
              {errors.confirmPassword.message}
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
            Criar conta
          </Button>

          <View style={styles.footer}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Já tem uma conta?
            </Text>
            <Link href="/(auth)/login" asChild>
              <Button
                mode="text"
                compact
                textColor={theme.colors.primary}
                labelStyle={styles.footerLink}
              >
                Entrar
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
    paddingBottom: 28,
  },
  iconRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.2,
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
