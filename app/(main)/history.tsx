import { View, FlatList, StyleSheet } from 'react-native';
import { Text, Chip } from 'react-native-paper';

import { useTasks } from '@/src/hooks/useTasks';
import { formatDate } from '@/src/utils/date';

export default function HistoryScreen() {
  const { tasks, isLoading } = useTasks();

  const completed = tasks
    .filter((t) => t.status === 'done' || t.status === 'skipped')
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.heading}>
        Histórico
      </Text>

      <FlatList
        data={completed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={completed.length === 0 && styles.emptyList}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={styles.empty}>
            {isLoading ? 'Carregando...' : 'Nenhuma tarefa concluída ainda.'}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.info}>
              <Text variant="bodyMedium">{item.title}</Text>
              <Text variant="labelSmall" style={styles.date}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
            <Chip
              compact
              style={[styles.chip, item.status === 'done' ? styles.done : styles.skipped]}
            >
              {item.status === 'done' ? 'Concluída' : 'Pulada'}
            </Chip>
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
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd' },
  info: { flex: 1 },
  date: { opacity: 0.5, marginTop: 2 },
  chip: { marginLeft: 8 },
  done: { backgroundColor: '#D4EDDA' },
  skipped: { backgroundColor: '#F8D7DA' },
});
