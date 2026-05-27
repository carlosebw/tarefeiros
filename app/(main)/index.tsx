import { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  ScrollView,
  StyleSheet,
  Dimensions,
  Modal as RNModal,
  TouchableWithoutFeedback,
  Image,
  Alert,
} from 'react-native';
import {
  Text,
  ActivityIndicator,
  Chip,
  FAB,
  Portal,
  Modal,
  Dialog,
  TextInput,
  Button,
  Switch,
  SegmentedButtons,
  useTheme,
} from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTasks } from '@/src/hooks/useTasks';
import { useFamilyStore } from '@/src/stores/familyStore';
import { useAuthStore } from '@/src/stores/authStore';
import { isToday } from '@/src/utils/date';
import { saveCompletion, deleteTaskWithCompletions } from '@/src/services/completions';
import TaskCard from '@/src/components/TaskCard';
import CompletionDetailsSheet from '@/src/components/CompletionDetailsSheet';
import type { Task } from '@/src/types';

const { height: SCREEN_H } = Dimensions.get('window');

const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MONTHS_SHORT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function getGreeting(firstName: string): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return `Bom dia, ${firstName}`;
  if (hour >= 12 && hour < 18) return `Boa tarde, ${firstName}`;
  return `Boa noite, ${firstName}`;
}

function getTodayFormatted(): string {
  const now = new Date();
  return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} de ${MONTHS_SHORT[now.getMonth()]}`;
}

function parseDateInput(value: string | undefined): Date | undefined {
  if (!value?.trim()) return undefined;
  const parts = value.split('/');
  if (parts.length !== 3) return undefined;
  const [day, month, year] = parts.map(Number);
  if (!day || !month || !year || year < 2000) return undefined;
  const d = new Date(year, month - 1, day);
  return isNaN(d.getTime()) ? undefined : d;
}

function formatDateToInput(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
}

const CATEGORIES: { value: Task['category']; label: string }[] = [
  { value: 'limpeza', label: 'Limpeza' },
  { value: 'cozinha', label: 'Cozinha' },
  { value: 'compras', label: 'Compras' },
  { value: 'lavanderia', label: 'Lavanderia' },
  { value: 'jardim', label: 'Jardim' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'animais', label: 'Animais' },
  { value: 'outro', label: 'Outro' },
];

const CATEGORY_VALUES = ['limpeza', 'cozinha', 'compras', 'lavanderia', 'jardim', 'manutencao', 'animais', 'outro'] as const;
const PRIORITY_VALUES = ['low', 'normal', 'urgent'] as const;
const RECURRENCE_VALUES = ['daily', 'weekly', 'monthly'] as const;

const schema = z.object({
  title: z.string().min(1, 'Título obrigatório').max(100),
  description: z.string().optional(),
  category: z.enum(CATEGORY_VALUES),
  priority: z.enum(PRIORITY_VALUES),
  assignedToSelf: z.boolean(),
  dueDate: z.string().optional(),
  isRecurring: z.boolean(),
  recurrenceFrequency: z.enum(RECURRENCE_VALUES).optional(),
  reminderEnabled: z.boolean(),
  reminderTime: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const DEFAULT_VALUES: FormValues = {
  title: '',
  description: '',
  category: 'limpeza',
  priority: 'normal',
  assignedToSelf: false,
  dueDate: '',
  isRecurring: false,
  recurrenceFrequency: 'weekly',
  reminderEnabled: false,
  reminderTime: '',
};

export default function TodayScreen() {
  const theme = useTheme();
  const { tasks, isLoading, error, createTask, updateTask, isCreating, isUpdating } = useTasks();
  const family = useFamilyStore((s) => s.family);
  const user = useAuthStore((s) => s.user);

  // Create modal state
  const [createVisible, setCreateVisible] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit modal state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Completion sheet state
  const [completionTask, setCompletionTask] = useState<Task | null>(null);
  // Details sheet state (for done tasks)
  const [detailsTask, setDetailsTask] = useState<Task | null>(null);
  // Delete confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [completionNote, setCompletionNote] = useState('');
  const [completionPhoto, setCompletionPhoto] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);

  const createForm = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULT_VALUES });
  const editForm = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULT_VALUES });

  const isRecurring = createForm.watch('isRecurring');
  const reminderEnabled = createForm.watch('reminderEnabled');
  const isEditRecurring = editForm.watch('isRecurring');
  const isEditReminderEnabled = editForm.watch('reminderEnabled');

  useEffect(() => {
    if (!editingTask) return;
    editForm.reset({
      title: editingTask.title,
      description: editingTask.description ?? '',
      category: editingTask.category,
      priority: editingTask.priority,
      assignedToSelf: editingTask.assignedTo === user?.id,
      dueDate: editingTask.dueDate ? formatDateToInput(editingTask.dueDate) : '',
      isRecurring: editingTask.isRecurring,
      recurrenceFrequency: editingTask.recurrence?.frequency ?? 'weekly',
      reminderEnabled: editingTask.reminderEnabled,
      reminderTime: editingTask.reminderTime ?? '',
    });
  }, [editingTask?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const todayTasks = tasks.filter((t) => {
    if (t.status === 'pending') return !t.dueDate || isToday(t.dueDate);
    if (t.status === 'done') {
      const ref = t.dueDate ?? t.completedAt;
      return ref ? isToday(ref) : false;
    }
    return false;
  });

  const firstName = user?.name?.split(' ')[0] ?? 'você';
  const pendingCount = todayTasks.filter((t) => t.status === 'pending').length;
  const doneCount = todayTasks.filter((t) => t.status === 'done').length;
  const subtitleText =
    todayTasks.length === 0
      ? 'Nenhuma tarefa para hoje'
      : pendingCount === 0
        ? `${doneCount} tarefa${doneCount !== 1 ? 's' : ''} concluída${doneCount !== 1 ? 's' : ''} hoje`
        : doneCount > 0
          ? `${pendingCount} pendente${pendingCount !== 1 ? 's' : ''} · ${doneCount} concluída${doneCount !== 1 ? 's' : ''}`
          : `${pendingCount} tarefa${pendingCount !== 1 ? 's' : ''} pendente${pendingCount !== 1 ? 's' : ''}`;

  // ── Create handlers ──────────────────────────────────────────────────────────

  const closeCreate = () => {
    createForm.reset(DEFAULT_VALUES);
    setCreateError(null);
    setCreateVisible(false);
  };

  const onCreateSubmit = async (values: FormValues) => {
    if (!family || !user) return;
    setCreateError(null);
    try {
      await createTask({
        familyId: family.id,
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        category: values.category,
        priority: values.priority,
        assignedTo: values.assignedToSelf ? user.id : undefined,
        dueDate: parseDateInput(values.dueDate),
        isRecurring: values.isRecurring,
        recurrence: values.isRecurring && values.recurrenceFrequency
          ? { frequency: values.recurrenceFrequency }
          : undefined,
        reminderEnabled: values.reminderEnabled,
        reminderTime: values.reminderEnabled && values.reminderTime ? values.reminderTime : undefined,
        overdueNotification: false,
        status: 'pending',
        points: 0,
        createdBy: user.id,
      });
      closeCreate();
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'Erro ao criar tarefa.');
    }
  };

  // ── Edit handlers ────────────────────────────────────────────────────────────

  const closeEdit = () => {
    setEditingTask(null);
    setEditError(null);
    editForm.reset(DEFAULT_VALUES);
  };

  const onEditSubmit = async (values: FormValues) => {
    if (!editingTask || !user) return;
    setEditError(null);
    try {
      await updateTask(editingTask.id, {
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        category: values.category,
        priority: values.priority,
        assignedTo: values.assignedToSelf ? user.id : undefined,
        dueDate: parseDateInput(values.dueDate),
        isRecurring: values.isRecurring,
        recurrence: values.isRecurring && values.recurrenceFrequency
          ? { frequency: values.recurrenceFrequency }
          : undefined,
        reminderEnabled: values.reminderEnabled,
        reminderTime: values.reminderEnabled && values.reminderTime ? values.reminderTime : undefined,
      });
      closeEdit();
    } catch (e) {
      setEditError(e instanceof Error ? e.message : 'Erro ao editar tarefa.');
    }
  };

  // ── Completion sheet handlers ────────────────────────────────────────────────

  const dismissCompletion = () => {
    setCompletionTask(null);
    setCompletionNote('');
    setCompletionPhoto(null);
    setCompletionError(null);
  };

  const pickFromGallery = () => {
    Alert.alert('Requer build EAS', 'Adicione expo-image-picker ao próximo build para habilitar a galeria.');
  };

  const takePhoto = () => {
    Alert.alert('Requer build EAS', 'Adicione expo-image-picker ao próximo build para habilitar a câmera.');
  };

  const confirmCompletion = async () => {
    if (!completionTask || !family || !user) return;
    setCompletionError(null);
    setIsConfirming(true);
    try {
      await updateTask(completionTask.id, {
        status: 'done',
        completedBy: user.id,
        completedByName: user.name,
        completedAt: new Date(),
      });
      await saveCompletion(
        completionTask,
        family,
        user.id,
        user.name,
        completionNote.trim() || undefined,
      );
      dismissCompletion();
    } catch (e) {
      setCompletionError(e instanceof Error ? e.message : 'Erro ao concluir tarefa.');
    } finally {
      setIsConfirming(false);
    }
  };

  // ── Delete handler ───────────────────────────────────────────────────────────

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteTaskWithCompletions(deleteTarget.id);
      setDeleteTarget(null);
      if (editingTask?.id === deleteTarget.id) closeEdit();
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Chip color helpers ───────────────────────────────────────────────────────

  const chipColors = (selected: boolean) => {
    const isDark = theme.dark;
    return {
      bg: selected ? (isDark ? '#A78BFA' : '#7C3AED') : (isDark ? '#1C1C1F' : '#FAFAFA'),
      text: selected ? (isDark ? '#0F0F11' : '#FFFFFF') : (isDark ? '#A78BFA' : '#7C3AED'),
      border: selected ? 'transparent' : (isDark ? 'rgba(167,139,250,0.3)' : 'rgba(124,58,237,0.3)'),
    };
  };

  // ── Loading / error guards ───────────────────────────────────────────────────

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <Text variant="bodyMedium" style={{ color: theme.colors.error }}>{error.message}</Text>
      </View>
    );
  }

  // ── Task form fields (shared between create and edit modals) ─────────────────

  const renderFormFields = (
    form: ReturnType<typeof useForm<FormValues>>,
    recurringOn: boolean,
    reminderOn: boolean,
  ) => {
    const { control, formState: { errors } } = form;
    return (
      <>
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, value } }) => (
            <TextInput label="Título *" value={value} onChangeText={onChange} error={!!errors.title} style={styles.input} mode="outlined" />
          )}
        />
        {errors.title && <Text style={[styles.fieldError, { color: theme.colors.error }]}>{errors.title.message}</Text>}

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, value } }) => (
            <TextInput label="Descrição (opcional)" value={value} onChangeText={onChange} multiline numberOfLines={2} style={styles.input} mode="outlined" />
          )}
        />

        <Text variant="labelLarge" style={[styles.sectionLabel, { color: theme.colors.onSurface }]}>Categoria</Text>
        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <View style={styles.chipWrap}>
              {CATEGORIES.map((c) => {
                const { bg, text, border } = chipColors(value === c.value);
                return (
                  <Chip
                    key={c.value}
                    onPress={() => onChange(c.value)}
                    compact
                    mode="flat"
                    style={[styles.selectChip, { backgroundColor: bg, borderWidth: 1, borderColor: border }]}
                    textStyle={{ color: text }}
                  >
                    {c.label}
                  </Chip>
                );
              })}
            </View>
          )}
        />

        <Text variant="labelLarge" style={[styles.sectionLabel, { color: theme.colors.onSurface }]}>Prioridade</Text>
        <Controller
          control={control}
          name="priority"
          render={({ field: { onChange, value } }) => (
            <SegmentedButtons
              value={value}
              onValueChange={onChange}
              buttons={[
                { value: 'low', label: 'Baixa' },
                { value: 'normal', label: 'Normal' },
                { value: 'urgent', label: 'Urgente' },
              ]}
              style={styles.segmented}
            />
          )}
        />

        <View style={styles.switchRow}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>Atribuir a mim</Text>
          <Controller
            control={control}
            name="assignedToSelf"
            render={({ field: { onChange, value } }) => <Switch value={value} onValueChange={onChange} />}
          />
        </View>

        <View style={{ opacity: recurringOn ? 0.4 : 1 }}>
          <Controller
            control={control}
            name="dueDate"
            render={({ field: { onChange, value } }) => (
              <TextInput
                label="Data (DD/MM/AAAA)"
                value={value}
                onChangeText={onChange}
                keyboardType="numeric"
                placeholder="Ex: 25/12/2025"
                style={styles.input}
                mode="outlined"
                disabled={recurringOn}
              />
            )}
          />
        </View>

        <View style={styles.switchRow}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>Recorrente</Text>
          <Controller
            control={control}
            name="isRecurring"
            render={({ field: { onChange, value } }) => <Switch value={value} onValueChange={onChange} />}
          />
        </View>

        {recurringOn && (
          <Controller
            control={control}
            name="recurrenceFrequency"
            render={({ field: { onChange, value } }) => (
              <SegmentedButtons
                value={value ?? 'weekly'}
                onValueChange={onChange}
                buttons={[
                  { value: 'daily', label: 'Diária' },
                  { value: 'weekly', label: 'Semanal' },
                  { value: 'monthly', label: 'Mensal' },
                ]}
                style={styles.segmented}
              />
            )}
          />
        )}

        <View style={styles.switchRow}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>Lembrete</Text>
          <Controller
            control={control}
            name="reminderEnabled"
            render={({ field: { onChange, value } }) => <Switch value={value} onValueChange={onChange} />}
          />
        </View>

        {reminderOn && (
          <Controller
            control={control}
            name="reminderTime"
            render={({ field: { onChange, value } }) => (
              <TextInput
                label="Horário (HH:MM)"
                value={value}
                onChangeText={onChange}
                keyboardType="numeric"
                placeholder="Ex: 09:00"
                style={styles.input}
                mode="outlined"
              />
            )}
          />
        )}
      </>
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text
          variant="headlineMedium"
          style={{ color: theme.colors.primary, fontWeight: '700' }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {getGreeting(firstName)}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
          {getTodayFormatted()}
        </Text>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}>
          {subtitleText}
        </Text>
      </View>

      <FlatList
        data={todayTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={todayTasks.length === 0 ? styles.emptyList : styles.listContent}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
            Adicione tarefas tocando no botão abaixo.
          </Text>
        }
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            assigneeName={item.assignedTo === user?.id ? user?.name : undefined}
            onComplete={item.status === 'pending' ? () => setCompletionTask(item) : undefined}
            onEdit={item.status === 'pending' ? () => setEditingTask(item) : undefined}
            onTap={item.status === 'done' ? () => setDetailsTask(item) : undefined}
            onDelete={item.status === 'pending' ? () => setDeleteTarget(item) : undefined}
          />
        )}
      />

      {/* ── Create modal ──────────────────────────────────────────────────────── */}
      <Portal>
        <Modal
          visible={createVisible}
          onDismiss={closeCreate}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface, maxHeight: SCREEN_H * 0.88 }]}
        >
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text variant="titleLarge" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
              Nova Tarefa
            </Text>
            {renderFormFields(createForm, isRecurring, reminderEnabled)}
            {createError && (
              <Text style={[styles.fieldError, { color: theme.colors.error, marginTop: 8 }]}>{createError}</Text>
            )}
            <Button mode="contained" onPress={createForm.handleSubmit(onCreateSubmit)} loading={isCreating} disabled={isCreating} style={styles.submitButton}>
              Criar Tarefa
            </Button>
            <Button mode="text" onPress={closeCreate} disabled={isCreating}>Cancelar</Button>
          </ScrollView>
        </Modal>

        {/* ── Delete confirmation dialog ────────────────────────────────────── */}
        <Dialog visible={!!deleteTarget} onDismiss={() => !isDeleting && setDeleteTarget(null)}>
          <Dialog.Title>Excluir tarefa</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button
              onPress={handleDeleteTask}
              loading={isDeleting}
              disabled={isDeleting}
              textColor={theme.colors.error}
            >
              Excluir
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* ── Edit modal ──────────────────────────────────────────────────────── */}
        <Modal
          visible={!!editingTask}
          onDismiss={closeEdit}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface, maxHeight: SCREEN_H * 0.88 }]}
        >
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text variant="titleLarge" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
              Editar Tarefa
            </Text>
            {renderFormFields(editForm, isEditRecurring, isEditReminderEnabled)}
            {editError && (
              <Text style={[styles.fieldError, { color: theme.colors.error, marginTop: 8 }]}>{editError}</Text>
            )}
            <Button mode="contained" onPress={editForm.handleSubmit(onEditSubmit)} loading={isUpdating} disabled={isUpdating} style={styles.submitButton}>
              Salvar alterações
            </Button>
            <Button mode="text" onPress={closeEdit} disabled={isUpdating}>Cancelar</Button>
            <Button
              mode="text"
              onPress={() => editingTask && setDeleteTarget(editingTask)}
              disabled={isUpdating}
              textColor={theme.colors.error}
              style={{ marginTop: 8 }}
            >
              Excluir tarefa
            </Button>
          </ScrollView>
        </Modal>
      </Portal>

      {/* ── Completion bottom sheet ───────────────────────────────────────────── */}
      <RNModal
        visible={!!completionTask}
        transparent
        animationType="slide"
        onRequestClose={dismissCompletion}
        statusBarTranslucent
      >
        <View style={styles.sheetContainer}>
          <TouchableWithoutFeedback onPress={dismissCompletion}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
            {/* Handle */}
            <View style={[styles.handle, { backgroundColor: theme.colors.outlineVariant }]} />

            <Text variant="titleMedium" style={{ color: theme.colors.onSurface, marginBottom: 4 }}>
              Concluir tarefa
            </Text>
            <Text
              variant="bodySmall"
              numberOfLines={2}
              style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}
            >
              {completionTask?.title}
            </Text>

            <TextInput
              label="Observação (opcional)"
              value={completionNote}
              onChangeText={setCompletionNote}
              multiline
              numberOfLines={3}
              mode="outlined"
              style={{ marginBottom: 12 }}
            />

            <View style={styles.photoRow}>
              <Button
                icon="camera"
                mode="outlined"
                onPress={takePhoto}
                style={{ flex: 1, marginRight: 8 }}
                compact
              >
                Câmera
              </Button>
              <Button
                icon="image"
                mode="outlined"
                onPress={pickFromGallery}
                style={{ flex: 1 }}
                compact
              >
                Galeria
              </Button>
            </View>

            {completionPhoto && (
              <Image source={{ uri: completionPhoto }} style={styles.photoPreview} resizeMode="cover" />
            )}

            {completionError && (
              <Text style={{ color: theme.colors.error, fontSize: 13, marginTop: 8 }}>
                {completionError}
              </Text>
            )}

            <Button
              mode="contained"
              onPress={confirmCompletion}
              loading={isConfirming}
              disabled={isConfirming}
              style={{ marginTop: 16, marginBottom: 8 }}
            >
              Confirmar conclusão
            </Button>
            <Button mode="text" onPress={dismissCompletion} disabled={isConfirming}>
              Cancelar
            </Button>
          </View>
        </View>
      </RNModal>

      <CompletionDetailsSheet
        task={detailsTask}
        currentUserId={user?.id ?? ''}
        currentUserName={user?.name ?? ''}
        onClose={() => setDetailsTask(null)}
        onReopenTask={() => setDetailsTask(null)}
      />

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color={theme.colors.onPrimary}
        onPress={() => setCreateVisible(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 20, paddingBottom: 16 },
  emptyList: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingBottom: 88 },
  fab: { position: 'absolute', right: 16, bottom: 24 },
  modal: { marginHorizontal: 16, borderRadius: 16, padding: 20 },
  modalTitle: { marginBottom: 16 },
  input: { marginBottom: 8 },
  sectionLabel: { marginTop: 12, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  selectChip: { marginBottom: 4 },
  segmented: { marginBottom: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  fieldError: { fontSize: 12, marginBottom: 4 },
  submitButton: { marginTop: 12, marginBottom: 4 },
  // Completion sheet
  sheetContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 48,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  photoRow: { flexDirection: 'row', marginBottom: 4 },
  photoPreview: { width: '100%', height: 160, borderRadius: 8, marginTop: 8 },
});
