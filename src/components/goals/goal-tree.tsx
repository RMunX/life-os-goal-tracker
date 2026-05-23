"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, MoreHorizontal, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { GoalWithRelations } from "@/types";
import { computeGoalScore } from "@/lib/score-engine";
import { scoreHex, formatRelativeDate, categoryIcon } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import { useUpdateGoal } from "@/hooks/use-goals";

interface GoalNodeProps {
  goal: GoalWithRelations;
  depth?: number;
}

function GoalNode({ goal, depth = 0 }: GoalNodeProps) {
  const [expanded, setExpanded] = useState(depth === 0);
  const { setSelectedGoal, selectedGoalId, openCreateGoal } = useUiStore();
  const updateGoal = useUpdateGoal();

  const goalScore = computeGoalScore(goal);
  const score = goal.scoreOverride ?? goalScore.score;
  const hasChildren = goal.children && goal.children.length > 0;
  const isSelected = selectedGoalId === goal.id;

  const statusColors: Record<string, string> = {
    ACTIVE: "success",
    PAUSED: "warning",
    COMPLETED: "outline",
    ARCHIVED: "secondary",
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-2 rounded-lg px-2 py-2 cursor-pointer transition-colors ${
          isSelected ? "bg-white/10" : "hover:bg-white/5"
        }`}
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
        onClick={() => setSelectedGoal(goal.id)}
      >
        <button
          className="shrink-0 w-5 h-5 flex items-center justify-center"
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) setExpanded(!expanded);
          }}
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )
          ) : (
            <Target className="h-3 w-3 text-muted-foreground/40" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {depth === 0 && (
              <span className="text-sm">{categoryIcon(goal.category)}</span>
            )}
            <span className="text-sm font-medium truncate">{goal.title}</span>
          </div>
          {goal.targetDate && (
            <span className="text-xs text-muted-foreground">
              {formatRelativeDate(goal.targetDate)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden group-hover:flex items-center gap-1">
            {depth < 2 && (
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation();
                  openCreateGoal(goal.id);
                }}
              >
                <Plus className="h-3 w-3" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={(e) => {
                e.stopPropagation();
                updateGoal.mutate({
                  id: goal.id,
                  data: { status: goal.status === "ACTIVE" ? "PAUSED" : "ACTIVE" },
                });
              }}
            >
              <MoreHorizontal className="h-3 w-3" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="w-16">
              <Progress
                value={score}
                indicatorColor={scoreHex(score)}
                className="h-1"
              />
            </div>
            <span
              className="text-xs font-bold tabular-nums w-7 text-right"
              style={{ color: scoreHex(score) }}
            >
              {Math.round(score)}
            </span>
          </div>
        </div>
      </div>

      {expanded && hasChildren && (
        <div>
          {goal.children.map((child) => (
            <GoalNode key={child.id} goal={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

interface GoalTreeProps {
  goals: GoalWithRelations[];
}

export function GoalTree({ goals }: GoalTreeProps) {
  const { openCreateGoal } = useUiStore();

  if (goals.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 px-4 text-center">
        <Target className="h-10 w-10 text-muted-foreground/40" />
        <div>
          <p className="text-sm font-medium">No goals yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Create your first goal to start tracking your life score.
          </p>
        </div>
        <Button size="sm" onClick={() => openCreateGoal()}>
          <Plus className="h-4 w-4 mr-1" />
          Add Goal
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      {goals.map((goal) => (
        <GoalNode key={goal.id} goal={goal} depth={0} />
      ))}
    </div>
  );
}
