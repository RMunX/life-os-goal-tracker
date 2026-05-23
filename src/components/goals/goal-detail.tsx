"use client";

import { useState } from "react";
import {
  Edit2,
  Plus,
  Trash2,
  Calendar,
  TrendingUp,
  Target,
  CheckCircle2,
  PauseCircle,
  Archive,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScoreGauge } from "@/components/dashboard/score-gauge";
import type { GoalWithRelations, Metric } from "@/types";
import { computeGoalScore } from "@/lib/score-engine";
import {
  scoreHex,
  formatDate,
  formatRelativeDate,
  categoryLabel,
  categoryIcon,
  metricTypeLabel,
} from "@/lib/utils";
import { useUpdateGoal, useDeleteGoal, useCreateMetric, useCreateMetricEntry } from "@/hooks/use-goals";
import { useUiStore } from "@/store/ui-store";

interface QuickUpdateProps {
  metric: Metric;
  onClose: () => void;
}

function QuickUpdate({ metric, onClose }: QuickUpdateProps) {
  const [value, setValue] = useState(metric.currentValue.toString());
  const createEntry = useCreateMetricEntry();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return;

    await createEntry.mutateAsync({
      metricId: metric.id,
      data: { value: numValue },
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      {metric.type === "BOOLEAN" ? (
        <Button
          type="button"
          variant={parseFloat(value) >= 1 ? "default" : "outline"}
          size="sm"
          onClick={() => setValue(parseFloat(value) >= 1 ? "0" : "1")}
        >
          {parseFloat(value) >= 1 ? "Done ✓" : "Not done"}
        </Button>
      ) : metric.type === "PERCENTAGE" ? (
        <Input
          type="number"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-20 h-8 text-sm"
        />
      ) : (
        <Input
          type="number"
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-24 h-8 text-sm"
        />
      )}
      {metric.unit && (
        <span className="text-xs text-muted-foreground">{metric.unit}</span>
      )}
      <Button type="submit" size="sm" disabled={createEntry.isPending}>
        Save
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onClose}>
        Cancel
      </Button>
    </form>
  );
}

interface GoalDetailProps {
  goal: GoalWithRelations;
}

export function GoalDetail({ goal }: GoalDetailProps) {
  const [editingMetricId, setEditingMetricId] = useState<string | null>(null);
  const [showAddMetric, setShowAddMetric] = useState(false);
  const [newMetricName, setNewMetricName] = useState("");
  const [newMetricTarget, setNewMetricTarget] = useState("100");

  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const createMetric = useCreateMetric();
  const { openCreateGoal, setSelectedGoal } = useUiStore();

  const goalScore = computeGoalScore(goal);
  const score = goal.scoreOverride ?? goalScore.score;

  const handleAddMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMetricName.trim()) return;

    await createMetric.mutateAsync({
      goalId: goal.id,
      name: newMetricName.trim(),
      type: "NUMERIC",
      targetValue: parseFloat(newMetricTarget) || 100,
    });

    setNewMetricName("");
    setNewMetricTarget("100");
    setShowAddMetric(false);
  };

  const handleStatusChange = (status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED") => {
    updateGoal.mutate({ id: goal.id, data: { status } });
  };

  const handleDelete = async () => {
    if (!confirm("Archive this goal?")) return;
    await deleteGoal.mutateAsync(goal.id);
    setSelectedGoal(null);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span>{categoryIcon(goal.category)}</span>
            <span className="text-xs text-muted-foreground">{categoryLabel(goal.category)}</span>
            {goal.depth > 0 && (
              <span className="text-xs text-muted-foreground">
                · Depth {goal.depth}
              </span>
            )}
          </div>
          <h2 className="text-2xl font-bold">{goal.title}</h2>
          {goal.description && (
            <p className="text-muted-foreground text-sm mt-1">{goal.description}</p>
          )}
          {goal.targetDate && (
            <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formatRelativeDate(goal.targetDate)}</span>
              <span className="text-xs">({formatDate(goal.targetDate)})</span>
            </div>
          )}
        </div>
        <ScoreGauge score={score} size="md" />
      </div>

      {/* Status */}
      <div className="flex flex-wrap gap-2">
        {(["ACTIVE", "PAUSED", "COMPLETED"] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={goal.status === s ? "default" : "outline"}
            onClick={() => handleStatusChange(s)}
          >
            {s === "ACTIVE" && <Target className="h-3.5 w-3.5 mr-1" />}
            {s === "PAUSED" && <PauseCircle className="h-3.5 w-3.5 mr-1" />}
            {s === "COMPLETED" && <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Button>
        ))}
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive"
          onClick={handleDelete}
        >
          <Archive className="h-3.5 w-3.5 mr-1" />
          Archive
        </Button>
      </div>

      {/* Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Metrics</CardTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowAddMetric(!showAddMetric)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showAddMetric && (
            <form onSubmit={handleAddMetric} className="flex items-center gap-2 pb-3 border-b border-white/10">
              <Input
                placeholder="Metric name"
                value={newMetricName}
                onChange={(e) => setNewMetricName(e.target.value)}
                className="flex-1 h-8"
                autoFocus
              />
              <Input
                type="number"
                placeholder="Target"
                value={newMetricTarget}
                onChange={(e) => setNewMetricTarget(e.target.value)}
                className="w-20 h-8"
              />
              <Button type="submit" size="sm" disabled={createMetric.isPending}>
                Add
              </Button>
            </form>
          )}

          {goal.metrics.length === 0 && !showAddMetric && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No metrics yet. Add one to start tracking progress.
            </p>
          )}

          {goal.metrics.map((metric) => {
            const metricScore =
              metric.targetValue > 0
                ? Math.min(100, (metric.currentValue / metric.targetValue) * 100)
                : 0;

            return (
              <div key={metric.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{metric.name}</span>
                    <Badge variant="outline" className="text-xs py-0">
                      {metricTypeLabel(metric.type)}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() =>
                      setEditingMetricId(
                        editingMetricId === metric.id ? null : metric.id
                      )
                    }
                  >
                    <Edit2 className="h-3 w-3 mr-1" />
                    Update
                  </Button>
                </div>

                {editingMetricId === metric.id ? (
                  <QuickUpdate
                    metric={metric}
                    onClose={() => setEditingMetricId(null)}
                  />
                ) : (
                  <div className="flex items-center gap-3">
                    <Progress
                      value={metricScore}
                      indicatorColor={scoreHex(metricScore)}
                      className="flex-1 h-1.5"
                    />
                    <span className="text-xs tabular-nums text-muted-foreground min-w-[80px] text-right">
                      {metric.currentValue.toLocaleString()}
                      {metric.unit ? ` ${metric.unit}` : ""} / {metric.targetValue.toLocaleString()}
                      {metric.unit ? ` ${metric.unit}` : ""}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Sub-goals */}
      {goal.children && goal.children.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Sub-Goals</CardTitle>
              {goal.depth < 2 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openCreateGoal(goal.id)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {goal.children.map((child) => {
              const childScore = computeGoalScore(child);
              return (
                <div
                  key={child.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer"
                  onClick={() => setSelectedGoal(child.id)}
                >
                  <div className="flex-1 min-w-0">
                    <span className="text-sm truncate block">{child.title}</span>
                    <Progress
                      value={childScore.score}
                      indicatorColor={scoreHex(childScore.score)}
                      className="h-1 mt-1"
                    />
                  </div>
                  <span
                    className="text-sm font-bold tabular-nums"
                    style={{ color: scoreHex(childScore.score) }}
                  >
                    {Math.round(childScore.score)}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {goal.depth < 2 && (!goal.children || goal.children.length === 0) && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => openCreateGoal(goal.id)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Sub-Goal
        </Button>
      )}
    </div>
  );
}
