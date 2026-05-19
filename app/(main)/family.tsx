import { View, StyleSheet } from 'react-native';
import { Text, Button, Chip, Divider } from 'react-native-paper';

import { useFamily } from '@/src/hooks/useFamily';
import { useAuthStore } from '@/src/stores/authStore';
import { signOut } from '@/src/services/auth';

export default function FamilyScreen() {
  const { family } = useFamily();
  const user = useAuthStore((s) => s.user);

  const memberCount = family ? Object.keys(family.members).length : 0;
  const role = user && family ? family.members[user.id] : undefined;

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.heading}>
        Família
      </Text>

      {family && (
        <>
          <View style={styles.section}>
            <Text variant="titleLarge">{family.name}</Text>
            <Text variant="bodySmall" style={styles.subtitle}>
              {memberCount} {memberCount === 1 ? 'membro' : 'membros'}
            </Text>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.section}>
            <Text variant="titleSmall" style={styles.label}>
              Código de convite
            </Text>
            <Chip mode="outlined" style={styles.inviteChip}>
              {family.inviteCode}
            </Chip>
            <Text variant="bodySmall" style={styles.inviteHint}>
              Compartilhe este código para adicionar membros.
            </Text>
          </View>

          <Divider style={styles.divider} />

          {role && (
            <View style={styles.section}>
              <Text variant="labelMedium" style={styles.label}>
                Seu papel
              </Text>
              <Chip compact>{role === 'admin' ? 'Administrador' : 'Membro'}</Chip>
            </View>
          )}
        </>
      )}

      <View style={styles.footer}>
        <Button mode="outlined" onPress={signOut} textColor="red">
          Sair da conta
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  heading: { marginTop: 16, marginBottom: 12 },
  section: { paddingVertical: 12 },
  subtitle: { opacity: 0.6, marginTop: 2 },
  label: { opacity: 0.6, marginBottom: 8 },
  divider: { marginVertical: 4 },
  inviteChip: { alignSelf: 'flex-start', marginBottom: 6 },
  inviteHint: { opacity: 0.5 },
  footer: { position: 'absolute', bottom: 32, left: 16, right: 16 },
});
