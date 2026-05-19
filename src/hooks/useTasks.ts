import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  subscribeToFamilyTasks,
  createTask,
  updateTask,
  deleteTask,
} from '@/src/services/tasks';
import { useFamilyStore } from '@/src/stores/familyStore';
import type { Task } from '@/src/types';

export function useTasks() {
  const family = useFamilyStore((s) => s.family);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!family?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = subscribeToFamilyTasks(
      family.id,
      (updated) => {
        setTasks(updated);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setIsLoading(false);
      },
    );

    return unsubscribe;
  }, [family?.id]);

  const createMutation = useMutation({ mutationFn: createTask });

  const updateMutation = useMutation({
    mutationFn: ({
      taskId,
      updates,
    }: {
      taskId: string;
      updates: Parameters<typeof updateTask>[1];
    }) => updateTask(taskId, updates),
  });

  const deleteMutation = useMutation({ mutationFn: deleteTask });

  return {
    tasks,
    isLoading,
    error,
    createTask: createMutation.mutateAsync,
    updateTask: (taskId: string, updates: Parameters<typeof updateTask>[1]) =>
      updateMutation.mutateAsync({ taskId, updates }),
    deleteTask: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
