import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from './firebase';
import type { Task } from '@/src/types';

type FirestoreData = Record<string, unknown>;

function toFirestore(task: Omit<Task, 'id' | 'createdAt'>): FirestoreData {
  return {
    ...task,
    dueDate: task.dueDate ? Timestamp.fromDate(task.dueDate) : null,
    createdAt: serverTimestamp(),
  };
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
    dueDate: (data['dueDate'] as Timestamp | null)?.toDate(),
    isRecurring: data['isRecurring'] as boolean,
    recurrence: data['recurrence'] as Task['recurrence'],
    reminderEnabled: (data['reminderEnabled'] as boolean) ?? false,
    reminderTime: data['reminderTime'] as string | undefined,
    overdueNotification: (data['overdueNotification'] as boolean) ?? false,
    priority: (data['priority'] as Task['priority']) ?? 'normal',
    status: (data['status'] as Task['status']) ?? 'pending',
    points: (data['points'] as number) ?? 0,
    createdAt: (data['createdAt'] as Timestamp | null)?.toDate() ?? new Date(),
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
    const payload: FirestoreData = { ...updates };
    if (updates.dueDate) {
      payload['dueDate'] = Timestamp.fromDate(updates.dueDate);
    }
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
    orderBy('dueDate', 'asc'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const tasks = snapshot.docs.map((d) =>
        fromFirestore(d.id, d.data() as FirestoreData),
      );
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
