import { create } from 'zustand';
import type { Family } from '@/src/types';

interface FamilyState {
  family: Family | null;
  setFamily: (family: Family | null) => void;
}

export const useFamilyStore = create<FamilyState>((set) => ({
  family: null,
  setFamily: (family) => set({ family }),
}));
