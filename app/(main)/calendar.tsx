import { View, FlatList, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { useTasks } from '@/src/hooks/useTasks';
import { formatDate } from '@/src/utils/date';

export default function CalendarScreen() {
  const { tasks, isLoading } = useTasks();

  const scheduled = tasks
    .filter((t) => t.dueDate && t.status === 'pending')
    .sort((a, b) => (a.dueDate!.getTime() - b.dueDate!.getTime()));

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.heading}>
        Calendário
      </Text>

      <FlatList
        data={scheduled}
        keyExtractor={(item) => item.id}
        contentContainerStyle={scheduled.length === 0 && styles.emptyList}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={styles.empty}>
            {isLoading ? 'Carregando...' : 'Nenhuma tarefa agendada.'}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text variant="labelMedium" style={styles.date}>
              {formatDate(item.dueDate!)}
            </Text>
            <Text variant="bodyMedium" style={styles.title}>
              {item.title}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  heading: { marginTop: 16, marginBottom: 12 },
  emptyList: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { opacity: 0.6, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd' },
  date: { width: 80, opacity: 0.6 },
  title: { flex: 1 },
});
