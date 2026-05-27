import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  arrayUnion,
  deleteField,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { sendPushNotifications } from './notifications';
import type { Completion, CompletionComment, Family, Task } from '@/src/types';

type FirestoreData = Record<string, unknown>;

function fromFirestoreCompletion(id: string, data: FirestoreData): Completion {
  const rawComments = data['comments'] as Array<{
    authorId: string;
    authorName: string;
    text: string;
    createdAt: Timestamp | null;
  }> | undefined;

  return {
    id,
    taskId: data['taskId'] as string,
    familyId: data['familyId'] as string,
    completedBy: data['completedBy'] as string,
    completedByName: data['completedByName'] as string | undefined,
    completedAt: (data['completedAt'] as Timestamp | null)?.toDate() ?? new Date(),
    pointsEarned: (data['pointsEarned'] as number) ?? 0,
    note: data['note'] as string | undefined,
    photoUrl: data['photoUrl'] as string | undefined,
    comments: rawComments?.map((c) => ({
      authorId: c.authorId,
      authorName: c.authorName,
      text: c.text,
      createdAt: c.createdAt?.toDate() ?? new Date(),
    })),
  };
}

export async function saveCompletion(
  task: Task,
  family: Family,
  currentUserId: string,
  currentUserName: string,
  note?: string,
): Promise<void> {
  const data: FirestoreData = {
    taskId: task.id,
    familyId: task.familyId,
    completedBy: currentUserId,
    completedByName: currentUserName,
    completedAt: serverTimestamp(),
    pointsEarned: 10,
  };
  if (note) data['note'] = note;

  await addDoc(collection(db, 'completions'), data);

  const otherIds = Object.keys(family.members).filter((id) => id !== currentUserId);
  if (otherIds.length === 0) return;

  const snaps = await Promise.all(otherIds.map((id) => getDoc(doc(db, 'users', id))));
  const tokens = snaps
    .map((snap) => snap.data()?.['expoPushToken'] as string | undefined)
    .filter((t): t is string => !!t);

  await sendPushNotifications(
    tokens,
    'Tarefa concluída',
    `${currentUserName} concluiu: ${task.title}`,
  );
}

export async function getTaskCompletion(taskId: string): Promise<Completion | null> {
  const q = query(collection(db, 'completions'), where('taskId', '==', taskId), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0]!;
  return fromFirestoreCompletion(d.id, d.data() as FirestoreData);
}

export async function addComment(
  completionId: string,
  comment: Pick<CompletionComment, 'authorId' | 'authorName' | 'text'>,
): Promise<void> {
  await updateDoc(doc(db, 'completions', completionId), {
    comments: arrayUnion({
      authorId: comment.authorId,
      authorName: comment.authorName,
      text: comment.text,
      createdAt: Timestamp.now(),
    }),
  });
}

export async function reopenTask(taskId: string, completionId: string): Promise<void> {
  await updateDoc(doc(db, 'tasks', taskId), {
    status: 'pending',
    completedBy: deleteField(),
    completedByName: deleteField(),
    completedAt: deleteField(),
  });
  await deleteDoc(doc(db, 'completions', completionId));
}

export async function getCompletionsForFamily(familyId: string): Promise<Completion[]> {
  const q = query(collection(db, 'completions'), where('familyId', '==', familyId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => fromFirestoreCompletion(d.id, d.data() as FirestoreData))
    .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
}

export async function deleteTaskWithCompletions(taskId: string): Promise<void> {
  const q = query(collection(db, 'completions'), where('taskId', '==', taskId));
  const snap = await getDocs(q);
  await Promise.all([
    ...snap.docs.map((d) => deleteDoc(d.ref)),
    deleteDoc(doc(db, 'tasks', taskId)),
  ]);
}
