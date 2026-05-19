import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

export const generateDailyTasks = functions
  .region('southamerica-east1')
  .pubsub.schedule('0 6 * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const snapshot = await db
      .collection('tasks')
      .where('isRecurring', '==', true)
      .where('recurrence.frequency', '==', 'daily')
      .get();

    const batch = db.batch();

    snapshot.docs.forEach((doc) => {
      const task = doc.data();
      const newRef = db.collection('tasks').doc();
      batch.set(newRef, {
        ...task,
        id: newRef.id,
        status: 'pending',
        dueDate: admin.firestore.Timestamp.fromDate(today),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await batch.commit();
  });

export const generateWeeklyTasks = functions
  .region('southamerica-east1')
  .pubsub.schedule('0 6 * * 1')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    const today = new Date();
    const dayOfWeek = today.getDay();

    const snapshot = await db
      .collection('tasks')
      .where('isRecurring', '==', true)
      .where('recurrence.frequency', '==', 'weekly')
      .get();

    const batch = db.batch();

    snapshot.docs.forEach((doc) => {
      const task = doc.data() as Record<string, unknown>;
      const weekDays = (task['recurrence'] as Record<string, unknown>)?.['weekDays'] as number[] | undefined;
      if (!weekDays?.includes(dayOfWeek)) return;

      const dueDate = new Date();
      dueDate.setHours(0, 0, 0, 0);

      const newRef = db.collection('tasks').doc();
      batch.set(newRef, {
        ...task,
        id: newRef.id,
        status: 'pending',
        dueDate: admin.firestore.Timestamp.fromDate(dueDate),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await batch.commit();
  });
