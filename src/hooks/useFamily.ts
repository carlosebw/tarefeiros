import { useMutation } from '@tanstack/react-query';
import { createFamily, joinFamily } from '@/src/services/families';
import { useAuthStore } from '@/src/stores/authStore';
import { useFamilyStore } from '@/src/stores/familyStore';

export function useFamily() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const family = useFamilyStore((s) => s.family);
  const setFamily = useFamilyStore((s) => s.setFamily);

  const createMutation = useMutation({
    mutationFn: (name: string) => {
      if (!user) throw new Error('Usuário não autenticado.');
      return createFamily(name, user.id);
    },
    onSuccess: (newFamily) => {
      setFamily(newFamily);
      if (user) setUser({ ...user, familyId: newFamily.id });
    },
  });

  const joinMutation = useMutation({
    mutationFn: (inviteCode: string) => {
      if (!user) throw new Error('Usuário não autenticado.');
      return joinFamily(inviteCode, user.id);
    },
    onSuccess: (joinedFamily) => {
      setFamily(joinedFamily);
      if (user) setUser({ ...user, familyId: joinedFamily.id });
    },
  });

  return {
    family,
    isCreating: createMutation.isPending,
    isJoining: joinMutation.isPending,
    createError: createMutation.error,
    joinError: joinMutation.error,
    createFamily: createMutation.mutateAsync,
    joinFamily: joinMutation.mutateAsync,
  };
}
