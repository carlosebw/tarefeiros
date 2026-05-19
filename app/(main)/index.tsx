import { View, FlatList, StyleSheet } from 'react-native';
import { Text, ActivityIndicator, Chip } from 'react-native-paper';

import { useTasks } from '@/src/hooks/useTasks';
import { isToday } from '@/src/utils/date';

export default function TodayScreen() {
  const { tasks, isLoading, error } = useTasks();

  const todayTasks = tasks.filter(
    (t) => t.status === 'pending' && (!t.dueDate || isToday(t.dueDate)),
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text variant="bodyMedium" style={styles.errorText}>
          {error.message}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.heading}>
        Hoje
      </Text>

      <FlatList
        data={todayTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={todayTasks.length === 0 && styles.emptyList}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={styles.empty}>
            Nenhuma tarefa para hoje 🎉
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.taskCard}>
            <View style={styles.taskRow}>
              <Chip compact mode="outlined">
                {item.category}
              </Chip>
              <Chip compact style={styles.priorityChip}>
                {item.priority}
              </Chip>
            </View>
            <Text variant="titleMedium">{item.title}</Text>
            {item.description && (
              <Text variant="bodySmall" style={styles.description}>
                {item.description}
              </Text>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heading: { marginTop: 16, marginBottom: 12 },
  errorText: { color: 'red' },
  emptyList: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { opacity: 0.6, textAlign: 'center' },
  taskCard: { padding: 12, marginBottom: 8, borderRadius: 8, backgroundColor: '#F5F5F5' },
  taskRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  priorityChip: { marginLeft: 4 },
  description: { opacity: 0.6, marginTop: 4 },
});
