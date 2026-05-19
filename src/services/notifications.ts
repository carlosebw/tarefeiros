import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function saveFcmToken(userId: string, token: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { fcmToken: token });
}
