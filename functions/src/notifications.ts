import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();
const messaging = admin.messaging();

export const sendTaskReminders = functions
  .region('southamerica-east1')
  .pubsub.schedule('every 30 minutes')
  .onRun(async () => {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + 30 * 60 * 1000);

    const snapshot = await db
      .collection('tasks')
      .where('status', '==', 'pending')
      .where('reminderEnabled', '==', true)
      .get();

    const notifications = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as Record<string, unknown>))
      .filter((task) => {
        if (!task['reminderTime'] || !task['dueDate']) return false;
        const [h, m] = (task['reminderTime'] as string).split(':').map(Number);
        const reminderDate = (task['dueDate'] as admin.firestore.Timestamp).toDate();
        reminderDate.setHours(h as number, m as number, 0, 0);
        return reminderDate >= now && reminderDate <= windowEnd;
      });

    await Promise.allSettled(
      notifications.map((task) => sendToAssignee(task)),
    );
  });

export const sendOverdueNotifications = functions
  .region('southamerica-east1')
  .pubsub.schedule('every 60 minutes')
  .onRun(async () => {
    const now = admin.firestore.Timestamp.now();

    const snapshot = await db
      .collection('tasks')
      .where('status', '==', 'pending')
      .where('overdueNotification', '==', true)
      .where('dueDate', '<', now)
      .get();

    await Promise.allSettled(
      snapshot.docs.map((doc) =>
        sendToAssignee({ id: doc.id, ...doc.data() } as Record<string, unknown>),
      ),
    );
  });

async function sendToAssignee(task: Record<string, unknown>): Promise<void> {
  const assignedTo = task['assignedTo'] as string | undefined;
  if (!assignedTo) return;

  const userDoc = await db.collection('users').doc(assignedTo).get();
  const fcmToken = userDoc.data()?.['fcmToken'] as string | undefined;
  if (!fcmToken) return;

  await messaging.send({
    token: fcmToken,
    notification: {
      title: 'Tarefa pendente',
      body: task['title'] as string,
    },
    data: { taskId: task['id'] as string },
    android: { priority: 'high' },
  });
}
