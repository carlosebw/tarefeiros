import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { auth, db } from './firebase';
import type { User } from '@/src/types';

export async function signUp(name: string, email: string, password: string): Promise<User> {
  try {
    const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(firebaseUser, { displayName: name });

    const now = new Date();
    const userData: Omit<User, 'id'> = {
      name,
      email,
      points: 0,
      createdAt: now,
    };

    await setDoc(doc(db, 'users', firebaseUser.uid), {
      ...userData,
      createdAt: serverTimestamp(),
    });

    return { id: firebaseUser.uid, ...userData };
  } catch (err) {
    if (err instanceof FirebaseError) {
      throw new Error(mapAuthError(err.code));
    }
    throw err;
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    if (err instanceof FirebaseError) {
      throw new Error(mapAuthError(err.code));
    }
    throw err;
  }
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function getUser(userId: string): Promise<User | null> {
  const snap = await getDoc(doc(db, 'users', userId));
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    id: snap.id,
    name: data['name'] as string,
    email: data['email'] as string,
    avatarUrl: data['avatarUrl'] as string | undefined,
    fcmToken: data['fcmToken'] as string | undefined,
    familyId: data['familyId'] as string | undefined,
    points: (data['points'] as number) ?? 0,
    createdAt: (data['createdAt'] as { toDate(): Date } | null)?.toDate() ?? new Date(),
  };
}

export async function updateUserFcmToken(userId: string, fcmToken: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { fcmToken });
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Este e-mail já está em uso.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/user-not-found': 'Usuário não encontrado.',
  'auth/wrong-password': 'Senha incorreta.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
  'auth/network-request-failed': 'Sem conexão. Verifique sua internet.',
};

function mapAuthError(code: string): string {
  return AUTH_ERROR_MESSAGES[code] ?? 'Erro de autenticação. Tente novamente.';
}
