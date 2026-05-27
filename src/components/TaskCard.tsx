import { View, StyleSheet, Pressable } from 'react-native';
import { Text, IconButton, useTheme } from 'react-native-paper';
import type { Task } from '@/src/types';

const PRIORITY_COLOR: Record<Task['priority'], string> = {
  low: '#22C55E',
  normal: '#3B82F6',
  urgent: '#EF4444',
};

const PRIORITY_BG: Record<Task['priority'], string> = {
  low: '#DCFCE7',
  normal: '#DBEAFE',
  urgent: '#FEE2E2',
};

const PRIORITY_TEXT_COLOR: Record<Task['priority'], string> = {
  low: '#15803D',
  normal: '#1D4ED8',
  urgent: '#B91C1C',
};

const PRIORITY_LABEL: Record<Task['priority'], string> = {
  low: 'Baixa',
  normal: 'Normal',
  urgent: 'Urgente',
};

const CATEGORY_LABEL: Record<Task['category'], string> = {
  limpeza: 'Limpeza',
  cozinha: 'Cozinha',
  compras: 'Compras',
  lavanderia: 'Lavanderia',
  jardim: 'Jardim',
  manutencao: 'Manutenção',
  animais: 'Animais',
  outro: 'Outro',
};

function initials(name: string): string {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}

interface TaskCardProps {
  task: Task;
  assigneeName?: string;
  onComplete?: () => void;
  onEdit?: () => void;
  onTap?: () => void;
  onDelete?: () => void;
}

export default function TaskCard({ task, assigneeName, onComplete, onEdit, onTap, onDelete }: TaskCardProps) {
  const theme = useTheme();
  const isDone = task.status === 'done';
  const borderColor = PRIORITY_COLOR[task.priority];
  const badgeBg = PRIORITY_BG[task.priority];
  const badgeText = PRIORITY_TEXT_COLOR[task.priority];

  const cardBg = isDone
    ? (theme.dark ? '#1A1A1D' : '#F5F5F5')
    : theme.colors.surface;

  return (
    <Pressable
      onPress={isDone ? onTap : undefined}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: cardBg, shadowColor: theme.dark ? '#000' : '#374151', opacity: isDone ? (pressed ? 0.6 : 0.78) : 1 },
      ]}
    >
      {/* Left priority border */}
      <View
        style={[
          styles.priorityBar,
          {
            backgroundColor: borderColor,
            opacity: isDone ? 0.4 : 1,
            borderTopLeftRadius: 12,
            borderBottomLeftRadius: 12,
          },
        ]}
      />

      <View style={styles.content}>
        {/* Top row: category badge (top-right) */}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }} />
          <View style={[styles.categoryBadge, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text style={[styles.categoryText, { color: theme.colors.onSurfaceVariant }]}>
              {CATEGORY_LABEL[task.category]}
            </Text>
          </View>
        </View>

        {/* Title */}
        <Text
          variant="bodyLarge"
          numberOfLines={2}
          style={[
            styles.title,
            {
              color: isDone ? theme.colors.onSurfaceVariant : theme.colors.onSurface,
              textDecorationLine: isDone ? 'line-through' : 'none',
            },
          ]}
        >
          {task.title}
        </Text>

        {task.description && !isDone ? (
          <Text
            variant="bodySmall"
            numberOfLines={1}
            style={{ color: theme.colors.onSurfaceVariant, marginBottom: 4 }}
          >
            {task.description}
          </Text>
        ) : null}

        {/* Bottom row */}
        <View style={styles.bottomRow}>
          {isDone ? (
            <View style={styles.doneBadge}>
              <Text style={styles.doneBadgeText}>
                ✓ Concluída por {task.completedByName ?? 'alguém'}
              </Text>
            </View>
          ) : (
            <>
              <View style={[styles.priorityBadge, { backgroundColor: badgeBg }]}>
                <Text style={[styles.priorityLabel, { color: badgeText }]}>
                  {PRIORITY_LABEL[task.priority]}
                </Text>
              </View>
              {assigneeName ? (
                <View style={[styles.avatar, { backgroundColor: theme.colors.primaryContainer }]}>
                  <Text style={[styles.avatarText, { color: theme.colors.onPrimaryContainer }]}>
                    {initials(assigneeName)}
                  </Text>
                </View>
              ) : null}
            </>
          )}

          <View style={{ flex: 1 }} />

          {isDone ? (
            <IconButton
              icon="comment-outline"
              size={20}
              iconColor={theme.colors.onSurfaceVariant}
              onPress={onTap}
              style={styles.actionBtn}
            />
          ) : (
            <>
              {onDelete ? (
                <IconButton
                  icon="trash-can-outline"
                  size={20}
                  iconColor={theme.colors.error}
                  onPress={onDelete}
                  style={styles.actionBtn}
                />
              ) : null}
              <IconButton
                icon="check-circle-outline"
                size={22}
                iconColor="#22C55E"
                onPress={onComplete}
                style={styles.actionBtn}
              />
              <IconButton
                icon="pencil-outline"
                size={20}
                iconColor={theme.colors.onSurfaceVariant}
                onPress={onEdit}
                style={styles.actionBtn}
              />
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 10,
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  priorityBar: { width: 4 },
  content: { flex: 1, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  categoryBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  categoryText: { fontSize: 11, fontWeight: '500' },
  title: { fontWeight: '600', marginBottom: 4 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  priorityBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginRight: 8 },
  priorityLabel: { fontSize: 11, fontWeight: '600' },
  avatar: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 10, fontWeight: '700' },
  doneBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#DCFCE7',
    flexShrink: 1,
  },
  doneBadgeText: { fontSize: 11, fontWeight: '600', color: '#15803D' },
  actionBtn: { margin: 0 },
});
