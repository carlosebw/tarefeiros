import { useState } from 'react';
import { View, FlatList, StyleSheet, Dimensions, Pressable } from 'react-native';
import { Text, IconButton, useTheme } from 'react-native-paper';

import { useTasks } from '@/src/hooks/useTasks';
import { useAuthStore } from '@/src/stores/authStore';
import { isToday, isSameDay } from '@/src/utils/date';
import TaskCard from '@/src/components/TaskCard';
import CompletionDetailsSheet from '@/src/components/CompletionDetailsSheet';
import type { Task } from '@/src/types';

const SCREEN_W = Dimensions.get('window').width;
const H_PAD = 16;
const CELL_W = Math.floor((SCREEN_W - H_PAD * 2) / 7);

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const DAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getDayItems(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const lastDate = new Date(year, month + 1, 0).getDate();
  const offset = first.getDay();
  const items: (Date | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= lastDate; d++) items.push(new Date(year, month, d));
  return items;
}

interface DayCellProps {
  date: Date;
  hasTasks: boolean;
  selected: boolean;
  onPress: () => void;
}

function DayCell({ date, hasTasks, selected, onPress }: DayCellProps) {
  const theme = useTheme();
  const todayMark = isToday(date);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.cell, { width: CELL_W, height: CELL_W }]}
      hitSlop={4}
    >
      <View
        style={[
          styles.cellInner,
          selected && { backgroundColor: theme.colors.primary, borderRadius: CELL_W / 2 },
          !selected && todayMark && { borderWidth: 1.5, borderColor: theme.colors.primary, borderRadius: CELL_W / 2 },
        ]}
      >
        <Text
          style={[
            styles.dayNum,
            {
              color: selected
                ? theme.colors.onPrimary
                : todayMark
                  ? theme.colors.primary
                  : theme.colors.onSurface,
              fontWeight: todayMark ? '700' : '400',
            },
          ]}
        >
          {date.getDate()}
        </Text>
        {hasTasks && (
          <View
            style={[
              styles.dot,
              { backgroundColor: selected ? theme.colors.onPrimary : theme.colors.primary },
            ]}
          />
        )}
      </View>
    </Pressable>
  );
}

export default function CalendarScreen() {
  const theme = useTheme();
  const { tasks, updateTask } = useTasks();
  const user = useAuthStore((s) => s.user);

  const now = new Date();
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [detailsTask, setDetailsTask] = useState<Task | null>(null);

  const prevMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  // Tasks in the current month view that have a dueDate
  const monthTasks = tasks.filter(
    (t) =>
      t.dueDate != null &&
      t.dueDate instanceof Date &&
      !isNaN(t.dueDate.getTime()) &&
      t.dueDate.getFullYear() === viewYear &&
      t.dueDate.getMonth() === viewMonth,
  );

  console.log(
    '[Calendar] tasks total:', tasks.length,
    '| monthTasks:', monthTasks.length,
    '| viewYear:', viewYear, 'viewMonth:', viewMonth,
    '| dueDates:', tasks.map((t) => ({ title: t.title, dueDate: t.dueDate, type: typeof t.dueDate })),
  );

  // Day numbers (1-31) that have at least one task this month
  const daysWithTasks = new Set<number>(monthTasks.map((t) => t.dueDate!.getDate()));

  // Tasks for the selected day
  const selectedDayTasks: Task[] = selectedDay
    ? monthTasks.filter((t) => {
        const matches = isSameDay(t.dueDate!, selectedDay);
        console.log(
          '[Calendar] filter:', t.title,
          '| dueDate:', t.dueDate,
          '| selectedDay:', selectedDay,
          '| matches:', matches,
        );
        return matches;
      })
    : [];

  const dayItems = getDayItems(viewYear, viewMonth);

  const selectedLabel = selectedDay
    ? `${selectedDay.getDate()} de ${MONTH_NAMES[selectedDay.getMonth()].toLowerCase()} — ${
        selectedDayTasks.length === 0
          ? 'Nenhuma tarefa'
          : `${selectedDayTasks.length} tarefa${selectedDayTasks.length !== 1 ? 's' : ''}`
      }`
    : 'Toque em um dia para ver as tarefas';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text variant="headlineMedium" style={{ color: theme.colors.primary, fontWeight: '700' }}>
          Calendário
        </Text>
        <View style={styles.monthNav}>
          <IconButton
            icon="chevron-left"
            size={22}
            iconColor={theme.colors.primary}
            onPress={prevMonth}
            style={{ margin: 0 }}
          />
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.onSurface, minWidth: 130, textAlign: 'center' }}
          >
            {MONTH_NAMES[viewMonth]} {viewYear}
          </Text>
          <IconButton
            icon="chevron-right"
            size={22}
            iconColor={theme.colors.primary}
            onPress={nextMonth}
            style={{ margin: 0 }}
          />
        </View>
      </View>

      {/* Weekday headers — fixed, not scrollable */}
      <View style={styles.weekRow}>
        {DAY_HEADERS.map((d) => (
          <Text
            key={d}
            style={[styles.weekHeader, { width: CELL_W, color: theme.colors.onSurfaceVariant }]}
          >
            {d}
          </Text>
        ))}
      </View>

      {/* Day grid — fixed height, not inside ScrollView */}
      <View style={styles.grid}>
        {dayItems.map((date, i) =>
          date ? (
            <DayCell
              key={`${viewYear}-${viewMonth}-${date.getDate()}`}
              date={date}
              hasTasks={daysWithTasks.has(date.getDate())}
              selected={!!selectedDay && isSameDay(date, selectedDay)}
              onPress={() =>
                setSelectedDay((prev) =>
                  prev && isSameDay(prev, date) ? null : date,
                )
              }
            />
          ) : (
            <View key={`pad-${i}`} style={{ width: CELL_W, height: CELL_W }} />
          ),
        )}
      </View>

      {/* Selected day label */}
      <Text
        variant="labelMedium"
        style={{
          color: selectedDay ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
          paddingHorizontal: 4,
          marginBottom: 8,
          marginTop: 12,
        }}
      >
        {selectedLabel}
      </Text>

      {/* Task list — FlatList fills remaining space */}
      <FlatList
        data={selectedDayTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          selectedDayTasks.length === 0 ? styles.emptyList : { paddingBottom: 24 }
        }
        ListEmptyComponent={
          selectedDay ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
              Sem tarefas agendadas para este dia.
            </Text>
          ) : null
        }
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            assigneeName={item.assignedTo === user?.id ? user?.name : undefined}
            onComplete={
              item.status === 'pending'
                ? () =>
                    updateTask(item.id, {
                      status: 'done',
                      completedBy: user?.id,
                      completedByName: user?.name,
                      completedAt: new Date(),
                    })
                : undefined
            }
            onEdit={undefined}
            onTap={item.status === 'done' ? () => setDetailsTask(item) : undefined}
          />
        )}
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
  container: { flex: 1, paddingHorizontal: H_PAD },
  header: { paddingTop: 20, paddingBottom: 8 },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginLeft: -8,
  },
  weekRow: { flexDirection: 'row', marginBottom: 4 },
  weekHeader: { textAlign: 'center', fontSize: 12, fontWeight: '600', paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  cell: { alignItems: 'center', justifyContent: 'center', padding: 2 },
  cellInner: { width: CELL_W - 4, height: CELL_W - 4, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 13 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  emptyList: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
