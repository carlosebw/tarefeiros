export type TaskCategory =
  | 'limpeza'
  | 'cozinha'
  | 'compras'
  | 'lavanderia'
  | 'jardim'
  | 'manutencao'
  | 'animais'
  | 'outro';

export type TaskPriority = 'low' | 'normal' | 'urgent';
export type TaskStatus = 'pending' | 'done' | 'skipped';
export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly';

export interface RecurrenceConfig {
  frequency: RecurrenceFrequency;
  weekDays?: number[];
  dayOfMonth?: number;
}

export interface Task {
  id: string;
  familyId: string;
  title: string;
  description?: string;
  category: TaskCategory;
  assignedTo?: string;
  createdBy: string;
  dueDate?: Date;
  isRecurring: boolean;
  recurrence?: RecurrenceConfig;
  reminderEnabled: boolean;
  reminderTime?: string;
  overdueNotification: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  points: number;
  createdAt: Date;
  // Populated when task is marked done
  completedBy?: string;
  completedByName?: string;
  completedAt?: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  fcmToken?: string;
  familyId?: string;
  points: number;
  createdAt: Date;
}

export interface Family {
  id: string;
  name: string;
  inviteCode: string;
  createdBy: string;
  createdAt: Date;
  members: Record<string, 'admin' | 'member'>;
}

export interface CompletionComment {
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Date;
}

export interface Completion {
  id: string;
  taskId: string;
  familyId: string;
  completedBy: string;
  completedByName?: string;
  completedAt: Date;
  pointsEarned: number;
  note?: string;
  photoUrl?: string;
  comments?: CompletionComment[];
}
