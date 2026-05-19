import * as admin from 'firebase-admin';

admin.initializeApp();

export { sendTaskReminders, sendOverdueNotifications } from './notifications';
export { generateDailyTasks, generateWeeklyTasks } from './scheduler';
