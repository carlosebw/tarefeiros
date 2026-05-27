import { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Pressable } from 'react-native';
import { Text, Chip, ActivityIndicator, useTheme } from 'react-native-paper';

import { useTasks } from '@/src/hooks/useTasks';
import { useAuthStore } from '@/src/stores/authStore';
import { useFamilyStore } from '@/src/stores/familyStore';
import { getCompletionsForFamily } from '@/src/services/completions';
import { formatCompletionDate } from '@/src/utils/date';
import CompletionDetailsSheet from '@/src/components/CompletionDetailsSheet';
import type { Completion, Task } from '@/src/types';

const CATEGORY_LABEL: Record<Task['category'], string> = {
  limpeza: 'Limpeza', cozinha: 'Cozinha', compras: 'Compras',
  lavanderia: 'Lavanderia', jardim: 'Jardim', manutencao: 'Manutenção',
  animais: 'Animais', outro: 'Outro',
};

function initials(name: string): string {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}

export default function HistoryScreen() {
  const theme = useTheme();
  const { tasks, isLoading } = useTasks();
  const user = useAuthStore((s) => s.user);
  const family = useFamilyStore((s) => s.family);

  const [completionsMap, setCompletionsMap] = useState<Record<string, Completion>>({});
  const [loadingCompletions, setLoadingCompletions] = useState(false);
  const [detailsTask, setDetailsTask] = useState<Task | null>(null);

  useEffect(() => {
    if (!family?.id) return;
    setLoadingCompletions(true);
    getCompletionsForFamily(family.id)
      .then((comps) => {
        const map: Record<string, Completion> = {};
        comps.forEach((c) => { map[c.taskId] = c; });
        setCompletionsMap(map);
      })
      .finally(() => setLoadingCompletions(false));
  }, [family?.id]);

  const completed = tasks
    .filter((t) => t.status === 'done' || t.status === 'skipped')
    .sort((a, b) => {
      const aT = (a.completedAt ?? a.createdAt).getTime();
      const bT = (b.completedAt ?? b.createdAt).getTime();
      return bT - aT;
    });

  const userDoneCount = tasks.filter(
    (t) =>
      t.status === 'done' &&
      (t.completedBy === user?.id || (!t.completedBy && t.createdBy === user?.id)),
  ).length;

  const subtitleText =
    userDoneCount > 0
      ? `${userDoneCount} tarefa${userDoneCount !== 1 ? 's' : ''} concluída${userDoneCount !== 1 ? 's' : ''} por você`
      : 'Nenhuma tarefa concluída ainda';

  if (isLoading || loadingCompletions) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={{ color: theme.colors.primary, fontWeight: '700' }}>
          Histórico
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
          {subtitleText}
        </Text>
      </View>

      <FlatList
        data={completed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={completed.length === 0 ? styles.emptyList : { paddingBottom: 32 }}
        ListEmptyComponent={
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}
          >
            Nenhuma tarefa concluída ainda.
          </Text>
        }
        renderItem={({ item }) => {
          const completion = completionsMap[item.id];
          const completerName = item.completedByName ?? completion?.completedByName;
          const completedAt = item.completedAt ?? completion?.completedAt;
          const commentCount = completion?.comments?.length ?? 0;
          const isDone = item.status === 'done';

          return (
            <Pressable
              onPress={isDone ? () => setDetailsTask(item) : undefined}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: theme.colors.surface, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              {/* Title row */}
              <View style={styles.titleRow}>
                <Text
                  variant="bodyMedium"
                  numberOfLines={2}
                  style={{
                    flex: 1,
                    color: theme.colors.onSurface,
                    fontWeight: '600',
                    textDecorationLine: isDone ? 'line-through' : 'none',
                    marginRight: 8,
                  }}
                >
                  {item.title}
                </Text>
                <Chip
                  compact
                  mode="flat"
                  style={{
                    backgroundColor: isDone
                      ? theme.colors.secondaryContainer
                      : theme.colors.errorContainer,
                  }}
                  textStyle={{
                    color: isDone
                      ? theme.colors.onSecondaryContainer
                      : theme.colors.onErrorContainer,
                    fontSize: 11,
                  }}
                >
                  {isDone ? 'Concluída' : 'Pulada'}
                </Chip>
              </View>

              {/* Category + date row */}
              <View style={styles.metaRow}>
                <View style={[styles.categoryPill, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>
                    {CATEGORY_LABEL[item.category]}
                  </Text>
                </View>
                {completedAt && (
                  <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
                    {formatCompletionDate(completedAt)}
                  </Text>
                )}
              </View>

              {/* Completer row */}
              {completerName && (
                <View style={styles.completerRow}>
                  <View style={[styles.completerAvatar, { backgroundColor: theme.colors.primaryContainer }]}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: theme.colors.onPrimaryContainer }}>
                      {initials(completerName)}
                    </Text>
                  </View>
                  <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {completerName}
                  </Text>
                  {commentCount > 0 && (
                    <View style={styles.commentCount}>
                      <Text style={{ fontSize: 10, color: theme.colors.onSurfaceVariant }}>
                        💬 {commentCount}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </Pressable>
          );
        }}
      />

      <CompletionDetailsSheet
        task={detailsTask}
        currentUserId={user?.id ?? ''}
        currentUserName={user?.name ?? ''}
        onClose={() => setDetailsTask(null)}
        onReopenTask={() => setDetailsTask(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 20, paddingBottom: 16 },
  emptyList: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    elevation: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  categoryPill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  completerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  completerAvatar: {
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  commentCount: { marginLeft: 4 },
});
