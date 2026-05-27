import { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Modal as RNModal,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import { Text, ActivityIndicator, TextInput, Button, Dialog, Portal, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTaskCompletion, addComment, reopenTask, deleteTaskWithCompletions } from '@/src/services/completions';
import { formatCompletionDate, formatRelativeTime } from '@/src/utils/date';
import type { Completion, Task } from '@/src/types';

const CATEGORY_LABEL: Record<Task['category'], string> = {
  limpeza: 'Limpeza', cozinha: 'Cozinha', compras: 'Compras',
  lavanderia: 'Lavanderia', jardim: 'Jardim', manutencao: 'Manutenção',
  animais: 'Animais', outro: 'Outro',
};

function initials(name: string): string {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}

interface CompletionDetailsSheetProps {
  task: Task | null;
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  onReopenTask: () => void;
}

export default function CompletionDetailsSheet({
  task,
  currentUserId,
  currentUserName,
  onClose,
  onReopenTask,
}: CompletionDetailsSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!task) {
      setCompletion(null);
      setComment('');
      setCommentError(null);
      return;
    }
    setLoading(true);
    getTaskCompletion(task.id)
      .then(setCompletion)
      .catch(() => setCompletion(null))
      .finally(() => setLoading(false));
  }, [task?.id]);

  const handleAddComment = async () => {
    if (!completion || !comment.trim()) return;
    setAddingComment(true);
    setCommentError(null);
    const newComment = {
      authorId: currentUserId,
      authorName: currentUserName,
      text: comment.trim(),
      createdAt: new Date(),
    };
    try {
      await addComment(completion.id, newComment);
      setCompletion((prev) =>
        prev ? { ...prev, comments: [...(prev.comments ?? []), newComment] } : null,
      );
      setComment('');
    } catch {
      setCommentError('Erro ao enviar comentário.');
    } finally {
      setAddingComment(false);
    }
  };

  const handleReopen = async () => {
    if (!task || !completion) return;
    setReopening(true);
    try {
      await reopenTask(task.id, completion.id);
      onClose();
      onReopenTask();
    } finally {
      setReopening(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    setDeleting(true);
    try {
      await deleteTaskWithCompletions(task.id);
      setShowDeleteDialog(false);
      onClose();
      onReopenTask();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <RNModal
      visible={!!task}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>

        <View style={[styles.sheet, { backgroundColor: theme.colors.surface, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: theme.colors.outlineVariant }]} />

          {loading ? (
            <ActivityIndicator style={{ margin: 32 }} />
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {/* Header */}
              <View style={[styles.headerRow, { borderBottomColor: theme.colors.outlineVariant }]}>
                <View style={[styles.categoryPill, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 11, fontWeight: '500' }}>
                    {task ? CATEGORY_LABEL[task.category] : ''}
                  </Text>
                </View>
              </View>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, marginBottom: 4, marginTop: 12 }}>
                {task?.title}
              </Text>
              {completion?.completedAt ? (
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
                  Concluída em {formatCompletionDate(completion.completedAt)}
                </Text>
              ) : null}

              {/* Photo */}
              {completion?.photoUrl ? (
                <Image
                  source={{ uri: completion.photoUrl }}
                  style={styles.photo}
                  resizeMode="cover"
                />
              ) : null}

              {/* Note */}
              {completion?.note ? (
                <View style={[styles.noteBox, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 4 }}>
                    Observação
                  </Text>
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                    {completion.note}
                  </Text>
                </View>
              ) : null}

              {/* Comments section */}
              <Text
                variant="labelMedium"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 16, marginBottom: 8 }}
              >
                Comentários ({completion?.comments?.length ?? 0})
              </Text>

              {(completion?.comments ?? []).map((c, i) => (
                <View key={i} style={styles.commentRow}>
                  <View style={[styles.commentAvatar, { backgroundColor: theme.colors.primaryContainer }]}>
                    <Text style={{ color: theme.colors.onPrimaryContainer, fontSize: 10, fontWeight: '700' }}>
                      {initials(c.authorName)}
                    </Text>
                  </View>
                  <View style={styles.commentBody}>
                    <View style={styles.commentMeta}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
                        {c.authorName}
                      </Text>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {formatRelativeTime(c.createdAt)}
                      </Text>
                    </View>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurface }}>
                      {c.text}
                    </Text>
                  </View>
                </View>
              ))}

              {/* Add comment */}
              <View style={styles.addCommentRow}>
                <TextInput
                  label="Adicionar comentário"
                  value={comment}
                  onChangeText={setComment}
                  mode="outlined"
                  style={{ flex: 1, marginRight: 8 }}
                  dense
                  onSubmitEditing={handleAddComment}
                  returnKeyType="send"
                />
                <Button
                  mode="contained-tonal"
                  onPress={handleAddComment}
                  loading={addingComment}
                  disabled={addingComment || !comment.trim()}
                  compact
                  style={{ alignSelf: 'center', marginTop: 6 }}
                >
                  Enviar
                </Button>
              </View>
              {commentError ? (
                <Text style={{ color: theme.colors.error, fontSize: 12, marginBottom: 4 }}>
                  {commentError}
                </Text>
              ) : null}

              {/* Actions */}
              <View style={styles.actions}>
                {completion ? (
                  <Button
                    mode="outlined"
                    onPress={handleReopen}
                    loading={reopening}
                    disabled={reopening || deleting}
                    icon="restore"
                    style={styles.reopenBtn}
                  >
                    Reabrir tarefa
                  </Button>
                ) : null}

                {task ? (
                  <Button
                    mode="text"
                    onPress={() => setShowDeleteDialog(true)}
                    disabled={reopening || deleting}
                    textColor={theme.colors.onSurfaceVariant}
                    style={styles.deleteBtn}
                    labelStyle={{ fontSize: 13 }}
                  >
                    Excluir tarefa
                  </Button>
                ) : null}
              </View>
            </ScrollView>
          )}
        </View>
      </View>

      <Portal>
        <Dialog visible={showDeleteDialog} onDismiss={() => !deleting && setShowDeleteDialog(false)}>
          <Dialog.Title>Excluir tarefa</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowDeleteDialog(false)} disabled={deleting}>
              Cancelar
            </Button>
            <Button
              onPress={handleDelete}
              loading={deleting}
              disabled={deleting}
              textColor={theme.colors.error}
            >
              Excluir
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: '85%',
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  categoryPill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  photo: { width: '100%', height: 180, borderRadius: 10, marginBottom: 12 },
  noteBox: { borderRadius: 10, padding: 12, marginBottom: 8 },
  commentRow: { flexDirection: 'row', marginBottom: 12 },
  commentAvatar: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  commentBody: { flex: 1 },
  commentMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  addCommentRow: { flexDirection: 'row', marginTop: 8, marginBottom: 4 },
  actions: { marginTop: 16 },
  reopenBtn: { marginBottom: 4 },
  deleteBtn: { alignSelf: 'center' },
});
