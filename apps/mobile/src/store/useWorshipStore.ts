import { create } from 'zustand';
import type {
  DailyWorshipStatsDTO,
  KhatmahPlanDTO,
  KhatmahStatus,
} from '@wird/shared-types';
import {
  createKhatmahPlan,
  deleteKhatmahPlan,
  getActiveKhatmahPlan,
  listKhatmahPlans,
  setKhatmahCompletedPages,
  setKhatmahStatus,
} from '../database/khatmahRepository';
import { getDailyWorshipStats } from '../database/worshipRepository';
import { useAppStore } from './useAppStore';

interface WorshipStoreState {
  hydrated: boolean;
  activeKhatmah: KhatmahPlanDTO | null;
  khatmahPlans: KhatmahPlanDTO[];
  worshipStats: DailyWorshipStatsDTO | null;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  createPlan: (input: {
    title: string;
    targetDays: number;
    reminderEnabled?: boolean;
    reminderTime?: string | null;
  }) => Promise<KhatmahPlanDTO>;
  updateCompletedPages: (planId: string, completedPages: number) => Promise<void>;
  incrementPages: (planId: string, delta: number) => Promise<void>;
  setPlanStatus: (planId: string, status: KhatmahStatus) => Promise<void>;
  removePlan: (planId: string) => Promise<void>;
}

export const useWorshipStore = create<WorshipStoreState>((set, get) => ({
  hydrated: false,
  activeKhatmah: null,
  khatmahPlans: [],
  worshipStats: null,

  hydrate: async () => {
    if (get().hydrated) return;
    const [activeKhatmah, khatmahPlans, worshipStats] = await Promise.all([
      getActiveKhatmahPlan(),
      listKhatmahPlans(),
      getDailyWorshipStats(),
    ]);
    set({ hydrated: true, activeKhatmah, khatmahPlans, worshipStats });
  },

  refresh: async () => {
    const [activeKhatmah, khatmahPlans, worshipStats] = await Promise.all([
      getActiveKhatmahPlan(),
      listKhatmahPlans(),
      getDailyWorshipStats(),
    ]);
    set({ activeKhatmah, khatmahPlans, worshipStats });
  },

  createPlan: async (input) => {
    const plan = await createKhatmahPlan(input);
    await get().refresh();
    await useAppStore.getState().refreshHomeSummary();
    return plan;
  },

  updateCompletedPages: async (planId, completedPages) => {
    await setKhatmahCompletedPages(planId, completedPages);
    await get().refresh();
    await useAppStore.getState().refreshHomeSummary();
  },

  incrementPages: async (planId, delta) => {
    const target = get().khatmahPlans.find((p) => p.id === planId);
    if (!target) return;
    await setKhatmahCompletedPages(planId, target.completedPages + delta);
    await get().refresh();
    await useAppStore.getState().refreshHomeSummary();
  },

  setPlanStatus: async (planId, status) => {
    await setKhatmahStatus(planId, status);
    await get().refresh();
  },

  removePlan: async (planId) => {
    await deleteKhatmahPlan(planId);
    await get().refresh();
  },
}));
