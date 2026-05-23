"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  GoalWithRelations,
  CreateGoalInput,
  UpdateGoalInput,
  CreateMetricInput,
  CreateMetricEntryInput,
  DashboardData,
  LifeScore,
} from "@/types";

const fetcher = async <T>(url: string, options?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error ?? "Request failed");
  }
  return res.json();
};

// ─── Goals ─────────────────────────────────

export function useGoals() {
  return useQuery<GoalWithRelations[]>({
    queryKey: ["goals"],
    queryFn: () => fetcher("/api/goals"),
    staleTime: 1000 * 30,
  });
}

export function useGoal(id: string) {
  return useQuery<GoalWithRelations>({
    queryKey: ["goals", id],
    queryFn: () => fetcher(`/api/goals/${id}`),
    enabled: !!id,
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateGoalInput) =>
      fetcher<GoalWithRelations>("/api/goals", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateGoalInput }) =>
      fetcher<GoalWithRelations>(`/api/goals/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ["goals"] });
      const previous = qc.getQueryData<GoalWithRelations[]>(["goals"]);
      // Optimistic update (cast to satisfy tree updater)
      qc.setQueryData<GoalWithRelations[]>(["goals"], (old) =>
        updateInTree(old ?? [], id, data as Partial<GoalWithRelations>)
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(["goals"], ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetcher(`/api/goals/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ─── Metrics ────────────────────────────────

export function useCreateMetric() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMetricInput) =>
      fetcher("/api/metrics", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

export function useCreateMetricEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ metricId, data }: { metricId: string; data: CreateMetricEntryInput }) =>
      fetcher(`/api/metrics/${metricId}/entries`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ─── Scores & Dashboard ─────────────────────

export function useScores() {
  return useQuery<LifeScore>({
    queryKey: ["scores"],
    queryFn: () => fetcher("/api/scores"),
    staleTime: 1000 * 60,
  });
}

export function useDashboard() {
  return useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: () => fetcher("/api/dashboard"),
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60 * 5,
  });
}

// ─── Settings ───────────────────────────────

interface AppSettings {
  id: string;
  categoryWeights: Record<string, number>;
  ownMetricInfluence: number;
  emailNotifications: boolean;
  notificationEmail: string | null;
  weeklyReportEnabled: boolean;
  theme: string;
}

export function useSettings() {
  return useQuery<AppSettings>({
    queryKey: ["settings"],
    queryFn: () => fetcher("/api/settings"),
    staleTime: 1000 * 60 * 5,
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      fetcher("/api/settings", { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

// ─── Integrations ───────────────────────────

export function useIntegrations() {
  return useQuery({
    queryKey: ["integrations"],
    queryFn: () => fetcher("/api/integrations"),
    staleTime: 1000 * 30,
  });
}

export function useWhoopSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetcher("/api/integrations/whoop/sync", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["integrations"] });
    },
  });
}

// ─── Helpers ────────────────────────────────

function updateInTree(
  goals: GoalWithRelations[],
  id: string,
  update: Partial<GoalWithRelations>
): GoalWithRelations[] {
  return goals.map((g) => {
    if (g.id === id) return { ...g, ...update };
    if (g.children?.length) {
      return { ...g, children: updateInTree(g.children, id, update) };
    }
    return g;
  });
}
