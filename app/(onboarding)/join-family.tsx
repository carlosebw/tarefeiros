import { View, StyleSheet } from 'react-native';
import { Button, Text, TextInput, HelperText } from 'react-native-paper';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { useFamily } from '@/src/hooks/useFamily';

const schema = z.object({
  inviteCode: z
    .string()
    .min(6, 'Código inválido')
    .max(6, 'Código inválido')
    .regex(/^[A-Z0-9]+$/, 'Código inválido'),
});

type FormData = z.infer<typeof schema>;

export default function JoinFamilyScreen() {
  const { joinFamily, isJoining, joinError } = useFamily();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit({ inviteCode }: FormData) {
    await joinFamily(inviteCode);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.title}>
        Entrar em família
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        Insira o código de convite de 6 dígitos.
      </Text>

      <Controller
        control={control}
        name="inviteCode"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Código de convite"
            mode="outlined"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            value={value}
            onBlur={onBlur}
            onChangeText={(v) => onChange(v.toUpperCase())}
            error={!!errors.inviteCode}
          />
        )}
      />
      <HelperText type="error" visible={!!errors.inviteCode}>
        {errors.inviteCode?.message}
      </HelperText>

      {joinError && (
        <HelperText type="error" visible style={styles.globalError}>
          {joinError.message}
        </HelperText>
      )}

      <Button
        mode="contained"
        onPress={handleSubmit(onSubmit)}
        loading={isJoining}
        disabled={isJoining}
        style={styles.button}
      >
        Entrar
      </Button>

      <Link href="/(onboarding)/create-family" asChild>
        <Button mode="text">Criar nova família</Button>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  title: { textAlign: 'center', marginBottom: 8 },
  subtitle: { textAlign: 'center', marginBottom: 32, opacity: 0.7 },
  button: { marginTop: 8, marginBottom: 4 },
  globalError: { textAlign: 'center' },
});
