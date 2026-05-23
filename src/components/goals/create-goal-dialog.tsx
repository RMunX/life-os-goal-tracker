"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateGoal } from "@/hooks/use-goals";
import { useUiStore } from "@/store/ui-store";
import type { Category } from "@/types";
import { categoryLabel } from "@/lib/utils";

const CATEGORIES: Category[] = [
  "LIFE",
  "FINANCE",
  "CAREER",
  "PRODUCTIVITY",
  "HEALTH",
  "RELATIONSHIP",
];

export function CreateGoalDialog() {
  const { createGoalOpen, createGoalParentId, closeCreateGoal } = useUiStore();
  const createGoal = useCreateGoal();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("LIFE");
  const [targetDate, setTargetDate] = useState("");
  const [weight, setWeight] = useState("100");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await createGoal.mutateAsync({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      parentId: createGoalParentId ?? undefined,
      targetDate: targetDate ? new Date(targetDate).toISOString() : undefined,
      weight: parseFloat(weight) || 100,
    });

    setTitle("");
    setDescription("");
    setTargetDate("");
    setWeight("100");
    closeCreateGoal();
  };

  return (
    <Dialog open={createGoalOpen} onOpenChange={(open) => !open && closeCreateGoal()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {createGoalParentId ? "Add Sub-Goal" : "New Goal"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="What do you want to achieve?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              placeholder="Why does this goal matter?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          {!createGoalParentId && (
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {categoryLabel(cat)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="targetDate">Target Date</Label>
              <Input
                id="targetDate"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight">Weight (0–100)</Label>
              <Input
                id="weight"
                type="number"
                min={0}
                max={100}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={closeCreateGoal}>
              Cancel
            </Button>
            <Button type="submit" disabled={createGoal.isPending || !title.trim()}>
              {createGoal.isPending ? "Creating…" : "Create Goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
