"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScoreGauge } from "./score-gauge";
import type { CategoryScore } from "@/types";
import { categoryIcon, categoryLabel, scoreHex } from "@/lib/utils";

interface CategoryCardProps {
  category: CategoryScore;
  onClick?: () => void;
}

export function CategoryCard({ category, onClick }: CategoryCardProps) {
  return (
    <Card
      className="cursor-pointer hover:bg-white/8 transition-colors"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{categoryIcon(category.category)}</span>
            <span className="font-medium text-sm">{categoryLabel(category.category)}</span>
          </div>
          <ScoreGauge score={category.score} size="sm" />
        </div>
        <Progress
          value={category.score}
          indicatorColor={scoreHex(category.score)}
          className="h-1.5"
        />
        <div className="mt-2 text-xs text-muted-foreground">
          {category.goals.length} goal{category.goals.length !== 1 ? "s" : ""}
        </div>
      </CardContent>
    </Card>
  );
}
