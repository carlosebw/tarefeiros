import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from './firebase';
import type { Task } from '@/src/types';

type FirestoreData = Record<string, unknown>;

// Handles Timestamp, serialized {seconds,nanoseconds}, ISO string, or null/undefined
function parseDueDate(value: unknown): Date | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'string') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? undefined : d;
  }
  if (typeof value === 'object') {
    const v = value as Record<string, unknown>;
    if (typeof v['seconds'] === 'number') {
      return new Timestamp(v['seconds'] as number, (v['nanoseconds'] as number) ?? 0).toDate();
    }
  }
  return undefined;
}

function toFirestore(task: Omit<Task, 'id' | 'createdAt'>): FirestoreData {
  const data: FirestoreData = {
    familyId: task.familyId,
    title: task.title,
    category: task.category,
    createdBy: task.createdBy,
    isRecurring: task.isRecurring,
    reminderEnabled: task.reminderEnabled,
    overdueNotification: task.overdueNotification,
    priority: task.priority,
    status: task.status,
    points: task.points,
    dueDate: task.dueDate ? Timestamp.fromDate(task.dueDate) : null,
    createdAt: serverTimestamp(),
  };
  if (task.description) data['description'] = task.description;
  if (task.assignedTo) data['assignedTo'] = task.assignedTo;
  if (task.recurrence) data['recurrence'] = task.recurrence;
  if (task.reminderTime) data['reminderTime'] = task.reminderTime;
  return data;
}

function fromFirestore(id: string, data: FirestoreData): Task {
  return {
    id,
    familyId: data['familyId'] as string,
    title: data['title'] as string,
    description: data['description'] as string | undefined,
    category: data['category'] as Task['category'],
    assignedTo: data['assignedTo'] as string | undefined,
    createdBy: data['createdBy'] as string,
    dueDate: parseDueDate(data['dueDate']),
    isRecurring: data['isRecurring'] as boolean,
    recurrence: data['recurrence'] as Task['recurrence'],
    reminderEnabled: (data['reminderEnabled'] as boolean) ?? false,
    reminderTime: data['reminderTime'] as string | undefined,
    overdueNotification: (data['overdueNotification'] as boolean) ?? false,
    priority: (data['priority'] as Task['priority']) ?? 'normal',
    status: (data['status'] as Task['status']) ?? 'pending',
    points: (data['points'] as number) ?? 0,
    createdAt: (data['createdAt'] as Timestamp | null)?.toDate() ?? new Date(),
    completedBy: data['completedBy'] as string | undefined,
    completedByName: data['completedByName'] as string | undefined,
    completedAt: (data['completedAt'] as Timestamp | null)?.toDate(),
  };
}

export async function createTask(task: Omit<Task, 'id' | 'createdAt'>): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'tasks'), toFirestore(task));
    return ref.id;
  } catch (err) {
    throw wrapFirestoreError(err, 'criar tarefa');
  }
}

export async function updateTask(
  taskId: string,
  updates: Partial<Omit<Task, 'id' | 'createdAt' | 'familyId' | 'createdBy'>>,
): Promise<void> {
  try {
    const payload: FirestoreData = {};
    if (updates.title !== undefined) payload['title'] = updates.title;
    if (updates.description) payload['description'] = updates.description;
    if (updates.category !== undefined) payload['category'] = updates.category;
    if (updates.assignedTo) payload['assignedTo'] = updates.assignedTo;
    if (updates.dueDate) payload['dueDate'] = Timestamp.fromDate(updates.dueDate);
    if (updates.isRecurring !== undefined) payload['isRecurring'] = updates.isRecurring;
    if (updates.recurrence) payload['recurrence'] = updates.recurrence;
    if (updates.reminderEnabled !== undefined) payload['reminderEnabled'] = updates.reminderEnabled;
    if (updates.reminderTime) payload['reminderTime'] = updates.reminderTime;
    if (updates.overdueNotification !== undefined) payload['overdueNotification'] = updates.overdueNotification;
    if (updates.priority !== undefined) payload['priority'] = updates.priority;
    if (updates.status !== undefined) payload['status'] = updates.status;
    if (updates.points !== undefined) payload['points'] = updates.points;
    if (updates.completedBy !== undefined) payload['completedBy'] = updates.completedBy;
    if (updates.completedByName !== undefined) payload['completedByName'] = updates.completedByName;
    if (updates.completedAt !== undefined) payload['completedAt'] = Timestamp.fromDate(updates.completedAt);
    await updateDoc(doc(db, 'tasks', taskId), payload);
  } catch (err) {
    throw wrapFirestoreError(err, 'atualizar tarefa');
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (err) {
    throw wrapFirestoreError(err, 'excluir tarefa');
  }
}

export function subscribeToFamilyTasks(
  familyId: string,
  onUpdate: (tasks: Task[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'tasks'),
    where('familyId', '==', familyId),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const tasks = snapshot.docs
        .map((d) => fromFirestore(d.id, d.data() as FirestoreData))
        .sort((a, b) => {
          if (!a.dueDate && !b.dueDate) return b.createdAt.getTime() - a.createdAt.getTime();
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.getTime() - b.dueDate.getTime();
        });
      onUpdate(tasks);
    },
    (err) => onError(wrapFirestoreError(err, 'escutar tarefas')),
  );
}

function wrapFirestoreError(err: unknown, action: string): Error {
  if (err instanceof FirebaseError) {
    return new Error(`Falha ao ${action}: ${err.message} (${err.code})`);
  }
  if (err instanceof Error) return err;
  return new Error(`Falha ao ${action}.`);
}
