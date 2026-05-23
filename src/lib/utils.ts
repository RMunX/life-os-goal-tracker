import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatScore(score: number): string {
  return Math.round(score).toString();
}

export function scoreColorClass(score: number): string {
  if (score >= 71) return "text-green-500";
  if (score >= 41) return "text-amber-500";
  return "text-red-500";
}

export function scoreBgClass(score: number): string {
  if (score >= 71) return "bg-green-500";
  if (score >= 41) return "bg-amber-500";
  return "bg-red-500";
}

export function scoreHex(score: number): string {
  if (score >= 71) return "#22c55e";
  if (score >= 41) return "#f59e0b";
  return "#ef4444";
}

export function categoryLabel(cat: string): string {
  const labels: Record<string, string> = {
    LIFE: "Life",
    FINANCE: "Finance",
    CAREER: "Career",
    PRODUCTIVITY: "Productivity",
    HEALTH: "Health",
    RELATIONSHIP: "Relationship",
  };
  return labels[cat] ?? cat;
}

export function categoryIcon(cat: string): string {
  const icons: Record<string, string> = {
    LIFE: "🌟",
    FINANCE: "💰",
    CAREER: "💼",
    PRODUCTIVITY: "⚡",
    HEALTH: "❤️",
    RELATIONSHIP: "🤝",
  };
  return icons[cat] ?? "📌";
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

export function formatRelativeDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 7) return `${days}d left`;
  if (days <= 30) return `${Math.ceil(days / 7)}w left`;
  return formatDate(date);
}

export function metricTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    NUMERIC: "Numeric",
    BOOLEAN: "Yes/No",
    PERCENTAGE: "Percentage",
    STREAK: "Streak",
    HEALTH_SYNC: "Health Sync",
  };
  return labels[type] ?? type;
}
