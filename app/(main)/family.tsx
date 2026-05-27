import { useEffect, useState } from 'react';
import { View, StyleSheet, Share, ScrollView } from 'react-native';
import {
  Text,
  Chip,
  Divider,
  ActivityIndicator,
  useTheme,
  Menu,
  IconButton,
  Portal,
  Modal,
  TextInput,
  Button,
  Dialog,
} from 'react-native-paper';

import { useFamily } from '@/src/hooks/useFamily';
import { useAuthStore } from '@/src/stores/authStore';
import { getUser } from '@/src/services/auth';
import type { User } from '@/src/types';

export default function FamilyScreen() {
  const theme = useTheme();
  const { family, createFamily, joinFamily, leaveFamily, isCreating, isJoining, isLeaving } =
    useFamily();
  const user = useAuthStore((s) => s.user);

  const [memberDetails, setMemberDetails] = useState<Record<string, User>>({});
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [leaveDialogVisible, setLeaveDialogVisible] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [familyNameInput, setFamilyNameInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!family) return;
    const ids = Object.keys(family.members);
    setLoadingMembers(true);
    Promise.all(ids.map((id) => getUser(id)))
      .then((users) => {
        const map: Record<string, User> = {};
        users.forEach((u) => { if (u) map[u.id] = u; });
        setMemberDetails(map);
      })
      .finally(() => setLoadingMembers(false));
  }, [family?.id]);

  const handleShareInvite = async () => {
    if (!family) return;
    await Share.share({
      message: `Entre na minha família no Tarefeiro!\nCódigo de convite: ${family.inviteCode}`,
    });
  };

  const handleJoinFamily = async () => {
    setFormError(null);
    const code = inviteCodeInput.trim().toUpperCase();
    if (code.length < 6) { setFormError('Código deve ter 6 caracteres.'); return; }
    try {
      await joinFamily(code);
      setJoinModalVisible(false);
      setInviteCodeInput('');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Erro ao entrar na família.');
    }
  };

  const handleCreateFamily = async () => {
    setFormError(null);
    const name = familyNameInput.trim();
    if (name.length < 2) { setFormError('Nome deve ter ao menos 2 caracteres.'); return; }
    try {
      await createFamily(name);
      setCreateModalVisible(false);
      setFamilyNameInput('');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Erro ao criar família.');
    }
  };

  const handleLeaveFamily = async () => {
    try {
      await leaveFamily();
      setLeaveDialogVisible(false);
    } catch { /* auth gate redireciona */ }
  };

  const memberCount = family ? Object.keys(family.members).length : 0;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Custom header */}
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text
            variant="headlineMedium"
            style={{ color: theme.colors.primary, fontWeight: '700' }}
            numberOfLines={1}
          >
            {family?.name ?? 'Família'}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
            {memberCount} {memberCount === 1 ? 'membro' : 'membros'}
          </Text>
        </View>
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <IconButton
              icon="dots-vertical"
              iconColor={theme.colors.onBackground}
              onPress={() => setMenuVisible(true)}
            />
          }
        >
          <Menu.Item
            leadingIcon="account-multiple-plus"
            onPress={() => { setMenuVisible(false); setFormError(null); setJoinModalVisible(true); }}
            title="Entrar em outra família"
          />
          <Menu.Item
            leadingIcon="home-plus"
            onPress={() => { setMenuVisible(false); setFormError(null); setCreateModalVisible(true); }}
            title="Criar nova família"
          />
          <Divider />
          <Menu.Item
            leadingIcon="exit-run"
            onPress={() => { setMenuVisible(false); setLeaveDialogVisible(true); }}
            title="Sair da família atual"
            titleStyle={{ color: theme.colors.error }}
          />
        </Menu>
      </View>

      {!family ? (
        <View style={styles.centered}>
          <ActivityIndicator />
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
            Carregando família...
          </Text>
        </View>
      ) : (
        <>
          {/* Invite code card */}
          <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text variant="labelLarge" style={[styles.cardLabel, { color: theme.colors.onSurfaceVariant }]}>
              Código de convite
            </Text>
            <View style={styles.inviteRow}>
              <Chip
                mode="outlined"
                style={styles.inviteChip}
                textStyle={[styles.inviteCode, { color: theme.colors.primary }]}
              >
                {family.inviteCode}
              </Chip>
              <Button mode="contained-tonal" icon="share-variant" onPress={handleShareInvite} compact>
                Compartilhar
              </Button>
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}>
              Compartilhe este código para adicionar membros.
            </Text>
          </View>

          {/* Members list */}
          <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text variant="labelLarge" style={[styles.cardLabel, { color: theme.colors.onSurfaceVariant }]}>
              Membros
            </Text>
            {loadingMembers ? (
              <ActivityIndicator size="small" style={{ marginVertical: 12 }} />
            ) : (
              Object.entries(family.members).map(([memberId, memberRole], index, arr) => {
                const member = memberDetails[memberId];
                const isMe = memberId === user?.id;
                const initials = member?.name
                  ? member.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
                  : '?';

                return (
                  <View key={memberId}>
                    <View style={styles.memberRow}>
                      <View style={[styles.avatar, { backgroundColor: theme.colors.primaryContainer }]}>
                        <Text variant="labelLarge" style={{ color: theme.colors.onPrimaryContainer }}>
                          {initials}
                        </Text>
                      </View>
                      <View style={styles.memberInfo}>
                        <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                          {member?.name ?? memberId.slice(0, 8) + '…'}
                          {isMe ? ' (Você)' : ''}
                        </Text>
                        {member?.email ? (
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {member.email}
                          </Text>
                        ) : null}
                      </View>
                      <Chip compact mode="flat">
                        {memberRole === 'admin' ? 'Admin' : 'Membro'}
                      </Chip>
                    </View>
                    {index < arr.length - 1 && <Divider style={{ marginVertical: 2 }} />}
                  </View>
                );
              })
            )}
          </View>
        </>
      )}

      <Portal>
        <Modal
          visible={joinModalVisible}
          onDismiss={() => { setJoinModalVisible(false); setInviteCodeInput(''); setFormError(null); }}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}
        >
          <Text variant="titleLarge" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
            Entrar em outra família
          </Text>
          <TextInput
            label="Código de convite"
            value={inviteCodeInput}
            onChangeText={(t) => setInviteCodeInput(t.toUpperCase())}
            mode="outlined"
            autoCapitalize="characters"
            maxLength={6}
            style={styles.modalInput}
          />
          {formError && (
            <Text style={{ color: theme.colors.error, fontSize: 13, marginBottom: 8 }}>
              {formError}
            </Text>
          )}
          <Button mode="contained" onPress={handleJoinFamily} loading={isJoining} disabled={isJoining} style={{ marginBottom: 8 }}>
            Entrar
          </Button>
          <Button mode="text" onPress={() => { setJoinModalVisible(false); setInviteCodeInput(''); setFormError(null); }}>
            Cancelar
          </Button>
        </Modal>

        <Modal
          visible={createModalVisible}
          onDismiss={() => { setCreateModalVisible(false); setFamilyNameInput(''); setFormError(null); }}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}
        >
          <Text variant="titleLarge" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
            Criar nova família
          </Text>
          <TextInput
            label="Nome da família"
            value={familyNameInput}
            onChangeText={setFamilyNameInput}
            mode="outlined"
            maxLength={50}
            style={styles.modalInput}
          />
          {formError && (
            <Text style={{ color: theme.colors.error, fontSize: 13, marginBottom: 8 }}>
              {formError}
            </Text>
          )}
          <Button mode="contained" onPress={handleCreateFamily} loading={isCreating} disabled={isCreating} style={{ marginBottom: 8 }}>
            Criar
          </Button>
          <Button mode="text" onPress={() => { setCreateModalVisible(false); setFamilyNameInput(''); setFormError(null); }}>
            Cancelar
          </Button>
        </Modal>

        <Dialog visible={leaveDialogVisible} onDismiss={() => setLeaveDialogVisible(false)}>
          <Dialog.Title>Sair da família?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Você será removido de "{family?.name}" e precisará entrar ou criar uma nova família.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLeaveDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleLeaveFamily} loading={isLeaving} disabled={isLeaving} textColor={theme.colors.error}>
              Sair
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 12,
    marginRight: -8,
  },
  headerText: { flex: 1 },
  centered: { alignItems: 'center', paddingVertical: 40 },
  card: { borderRadius: 16, padding: 16, marginBottom: 12 },
  cardLabel: { marginBottom: 10 },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  inviteChip: { alignSelf: 'flex-start' },
  inviteCode: { fontWeight: '700', fontSize: 16, letterSpacing: 2 },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  memberInfo: { flex: 1 },
  modal: { marginHorizontal: 24, borderRadius: 16, padding: 24 },
  modalTitle: { marginBottom: 16 },
  modalInput: { marginBottom: 8 },
});
