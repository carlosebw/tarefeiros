import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, Text, TextInput, HelperText } from 'react-native-paper';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { useFamily } from '@/src/hooks/useFamily';

const schema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(50, 'Máximo de 50 caracteres'),
});

type FormData = z.infer<typeof schema>;

export default function CreateFamilyScreen() {
  const { createFamily, isCreating, createError } = useFamily();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit({ name }: FormData) {
    await createFamily(name);
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.title}>
        Criar família
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        Crie um grupo e convide os membros da sua família.
      </Text>

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Nome da família"
            mode="outlined"
            autoCapitalize="words"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={!!errors.name}
          />
        )}
      />
      <HelperText type="error" visible={!!errors.name}>
        {errors.name?.message}
      </HelperText>

      {createError && (
        <HelperText type="error" visible style={styles.globalError}>
          {createError.message}
        </HelperText>
      )}

      <Button
        mode="contained"
        onPress={handleSubmit(onSubmit)}
        loading={isCreating}
        disabled={isCreating}
        style={styles.button}
      >
        Criar família
      </Button>

      <Link href="/(onboarding)/join-family" asChild>
        <Button mode="text">Entrar em uma família existente</Button>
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
