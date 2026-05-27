import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

// Token registration requires expo-notifications (native module).
// When that package is added to an EAS build, replace this stub with the real implementation.
export async function registerExpoPushToken(_userId: string): Promise<void> {
  // no-op until expo-notifications is installed via EAS build
}

export async function sendPushNotifications(
  tokens: string[],
  title: string,
  body: string,
): Promise<void> {
  if (tokens.length === 0) return;
  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tokens.map((to) => ({ to, title, body, sound: 'default' }))),
    });
  } catch {
    // Best-effort — silently ignore
  }
}

export async function saveExpoPushToken(userId: string, token: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { expoPushToken: token });
}
