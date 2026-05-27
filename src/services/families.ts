import {
  doc,
  collection,
  setDoc,
  getDoc,
  updateDoc,
  deleteField,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from './firebase';
import { generateInviteCode } from '@/src/utils/code';
import type { Family } from '@/src/types';

type FirestoreData = Record<string, unknown>;

function fromFirestore(id: string, data: FirestoreData): Family {
  return {
    id,
    name: data['name'] as string,
    inviteCode: data['inviteCode'] as string,
    createdBy: data['createdBy'] as string,
    createdAt: (data['createdAt'] as Timestamp | null)?.toDate() ?? new Date(),
    members: data['members'] as Family['members'],
  };
}

export async function createFamily(name: string, userId: string): Promise<Family> {
  try {
    const inviteCode = generateInviteCode();
    const familyRef = doc(collection(db, 'families'));

    const members: Family['members'] = { [userId]: 'admin' };

    await setDoc(familyRef, {
      name,
      inviteCode,
      createdBy: userId,
      members,
      createdAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', userId), { familyId: familyRef.id });

    return {
      id: familyRef.id,
      name,
      inviteCode,
      createdBy: userId,
      createdAt: new Date(),
      members,
    };
  } catch (err) {
    throw wrapFirestoreError(err, 'criar família');
  }
}

export async function joinFamily(inviteCode: string, userId: string): Promise<Family> {
  const normalizedCode = inviteCode.trim().toUpperCase();

  const q = query(
    collection(db, 'families'),
    where('inviteCode', '==', normalizedCode),
  );

  const snapshot = await getDocs(q).catch((err) => {
    throw wrapFirestoreError(err, 'buscar família');
  });

  if (snapshot.empty) {
    throw new Error('Código de convite inválido ou expirado.');
  }

  const familyDoc = snapshot.docs[0]!;
  const family = fromFirestore(familyDoc.id, familyDoc.data() as FirestoreData);

  try {
    await updateDoc(doc(db, 'families', family.id), {
      [`members.${userId}`]: 'member',
    });
    await updateDoc(doc(db, 'users', userId), { familyId: family.id });
  } catch (err) {
    throw wrapFirestoreError(err, 'entrar na família');
  }

  return { ...family, members: { ...family.members, [userId]: 'member' } };
}

export async function leaveFamily(familyId: string, userId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'families', familyId), {
      [`members.${userId}`]: deleteField(),
    });
    await updateDoc(doc(db, 'users', userId), { familyId: deleteField() });
  } catch (err) {
    throw wrapFirestoreError(err, 'sair da família');
  }
}

export async function getFamily(familyId: string): Promise<Family | null> {
  const snap = await getDoc(doc(db, 'families', familyId)).catch((err) => {
    throw wrapFirestoreError(err, 'buscar família');
  });

  if (!snap.exists()) return null;
  return fromFirestore(snap.id, snap.data() as FirestoreData);
}

function wrapFirestoreError(err: unknown, action: string): Error {
  if (err instanceof FirebaseError) {
    return new Error(`Falha ao ${action}: ${err.message} (${err.code})`);
  }
  if (err instanceof Error) return err;
  return new Error(`Falha ao ${action}.`);
}
