"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Plus, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoalTree } from "@/components/goals/goal-tree";
import { GoalDetail } from "@/components/goals/goal-detail";
import { useGoals, useGoal } from "@/hooks/use-goals";
import { useUiStore } from "@/store/ui-store";
import type { GoalWithRelations } from "@/types";

function findGoal(goals: GoalWithRelations[], id: string): GoalWithRelations | null {
  for (const g of goals) {
    if (g.id === id) return g;
    if (g.children?.length) {
      const found = findGoal(g.children, id);
      if (found) return found;
    }
  }
  return null;
}

function GoalsContent() {
  const searchParams = useSearchParams();
  const filterCategory = searchParams.get("category");
  const { data: goals, isLoading, error } = useGoals();
  const { selectedGoalId, openCreateGoal } = useUiStore();

  const filtered = goals
    ? filterCategory
      ? goals.filter((g) => g.category === filterCategory)
      : goals
    : [];

  const selectedGoal = selectedGoalId && goals ? findGoal(goals, selectedGoalId) : null;

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-2">
          <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
          <p className="text-sm text-muted-foreground">Failed to load goals</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Goal List Panel */}
      <div className="w-80 border-r border-white/10 flex flex-col">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">Goals</h1>
            {filterCategory && (
              <p className="text-xs text-muted-foreground">{filterCategory}</p>
            )}
          </div>
          <Button size="sm" onClick={() => openCreateGoal()}>
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <GoalTree goals={filtered} />
        </div>
      </div>

      {/* Detail Panel */}
      <div className="flex-1 overflow-hidden">
        {selectedGoal ? (
          <GoalDetail goal={selectedGoal} />
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="text-center space-y-3">
              <div className="text-5xl">🎯</div>
              <div>
                <p className="font-medium">Select a goal</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Click any goal to see its details and metrics
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => openCreateGoal()}>
                <Plus className="h-4 w-4 mr-1" />
                Create your first goal
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center"><div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" /></div>}>
      <GoalsContent />
    </Suspense>
  );
}
