import { create } from "zustand";

interface UiState {
  selectedGoalId: string | null;
  sidebarOpen: boolean;
  createGoalOpen: boolean;
  createGoalParentId: string | null;
  quickUpdateMetricId: string | null;

  setSelectedGoal: (id: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  openCreateGoal: (parentId?: string) => void;
  closeCreateGoal: () => void;
  openQuickUpdate: (metricId: string) => void;
  closeQuickUpdate: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  selectedGoalId: null,
  sidebarOpen: true,
  createGoalOpen: false,
  createGoalParentId: null,
  quickUpdateMetricId: null,

  setSelectedGoal: (id) => set({ selectedGoalId: id }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  openCreateGoal: (parentId) =>
    set({ createGoalOpen: true, createGoalParentId: parentId ?? null }),
  closeCreateGoal: () =>
    set({ createGoalOpen: false, createGoalParentId: null }),
  openQuickUpdate: (metricId) => set({ quickUpdateMetricId: metricId }),
  closeQuickUpdate: () => set({ quickUpdateMetricId: null }),
}));
