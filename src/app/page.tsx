"use client";

import { RefreshCw, AlertTriangle, Plus, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreGauge } from "@/components/dashboard/score-gauge";
import { CategoryRadar } from "@/components/dashboard/radar-chart";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { CategoryCard } from "@/components/dashboard/category-card";
import { useDashboard } from "@/hooks/use-goals";
import { useUiStore } from "@/store/ui-store";
import { formatRelativeDate, categoryIcon, scoreHex } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { computeGoalScore } from "@/lib/score-engine";
import Link from "next/link";

export default function DashboardPage() {
  const { data, isLoading, error, refetch, isFetching } = useDashboard();
  const { openCreateGoal } = useUiStore();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Computing your life score…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
          <p className="text-sm text-muted-foreground">Failed to load dashboard</p>
          <Button size="sm" onClick={() => refetch()}>Retry</Button>
        </div>
      </div>
    );
  }

  const { lifeScore, atRiskGoals, streaks } = data;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString("de-DE", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" onClick={() => openCreateGoal()}>
              <Plus className="h-4 w-4 mr-1" />
              New Goal
            </Button>
          </div>
        </div>

        {/* Life Score Hero */}
        <Card className="bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border-indigo-500/20">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="text-center">
                <ScoreGauge score={lifeScore.total} size="lg" label="Life Score" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold mb-3">Weekly Trend</h2>
                <TrendChart trend={lifeScore.trend} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Category Grid */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Categories</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {lifeScore.categories.map((cat) => (
              <Link key={cat.category} href={`/goals?category=${cat.category}`}>
                <CategoryCard category={cat} />
              </Link>
            ))}
          </div>
        </div>

        {/* Radar + At Risk */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Category Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryRadar categories={lifeScore.categories} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  At Risk Goals
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {atRiskGoals.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  All goals are on track!
                </div>
              ) : (
                <div className="space-y-3">
                  {atRiskGoals.map((goal) => {
                    const score = computeGoalScore(goal);
                    return (
                      <div key={goal.id} className="flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">{categoryIcon(goal.category)}</span>
                            <span className="text-sm font-medium truncate">{goal.title}</span>
                          </div>
                          {goal.targetDate && (
                            <span className="text-xs text-muted-foreground">
                              {formatRelativeDate(goal.targetDate)}
                            </span>
                          )}
                          <Progress
                            value={score.score}
                            indicatorColor={scoreHex(score.score)}
                            className="h-1 mt-1"
                          />
                        </div>
                        <span
                          className="text-sm font-bold tabular-nums"
                          style={{ color: scoreHex(score.score) }}
                        >
                          {Math.round(score.score)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Streaks */}
        {streaks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Flame className="h-4 w-4 text-orange-500" />
                Streaks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {streaks.map((streak) => (
                  <div key={streak.goalId} className="text-center p-3 rounded-lg bg-white/5">
                    <div className="text-2xl font-bold text-orange-400">
                      {streak.currentStreak}
                    </div>
                    <div className="text-xs font-medium">{streak.goalTitle}</div>
                    <div className="text-xs text-muted-foreground">
                      Best: {streak.longestStreak}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
