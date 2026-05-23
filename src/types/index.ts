import type {
  Goal,
  Metric,
  MetricEntry,
  Integration,
  Settings,
  GoalNote,
  Category,
  GoalStatus,
  MetricType,
  Aggregation,
  DataSource,
  EntrySource,
  IntegrationProvider,
  IntegrationStatus,
  SyncFrequency,
} from "@prisma/client";

export type {
  Goal,
  Metric,
  MetricEntry,
  Integration,
  Settings,
  GoalNote,
  Category,
  GoalStatus,
  MetricType,
  Aggregation,
  DataSource,
  EntrySource,
  IntegrationProvider,
  IntegrationStatus,
  SyncFrequency,
};

// Extended types with relations
export interface GoalWithRelations extends Goal {
  children: GoalWithRelations[];
  metrics: MetricWithEntries[];
  notes: GoalNote[];
  score?: GoalScore;
}

export interface MetricWithEntries extends Metric {
  entries: MetricEntry[];
  score?: number;
}

// Score types
export interface MetricScore {
  metricId: string;
  name: string;
  score: number;
  currentValue: number;
  targetValue: number;
  weight: number;
}

export interface GoalScore {
  goalId: string;
  title: string;
  score: number;
  metrics: MetricScore[];
  children: GoalScore[];
  ownMetricScore: number;
  ownMetricInfluence: number;
  breakdown: ScoreBreakdown;
}

export interface ScoreBreakdown {
  ownMetricScore: number;
  childrenScore: number;
  weightedChildrenScore: number;
  finalScore: number;
}

export interface CategoryScore {
  category: Category;
  score: number;
  goals: GoalScore[];
  weight: number;
}

export interface LifeScore {
  total: number;
  categories: CategoryScore[];
  trend: ScoreTrend[];
  computedAt: string;
}

export interface ScoreTrend {
  date: string;
  score: number;
  categoryScores: Record<string, number>;
}

// Dashboard types
export interface DashboardData {
  lifeScore: LifeScore;
  atRiskGoals: GoalWithRelations[];
  streaks: StreakData[];
  recentActivity: ActivityItem[];
}

export interface StreakData {
  goalId: string;
  goalTitle: string;
  currentStreak: number;
  longestStreak: number;
  lastEntry: string | null;
}

export interface ActivityItem {
  id: string;
  type: "metric_update" | "goal_created" | "goal_completed" | "sync";
  description: string;
  timestamp: string;
}

// API request/response types
export interface CreateGoalInput {
  title: string;
  description?: string;
  category: Category;
  parentId?: string;
  targetDate?: string;
  weight?: number;
}

export interface UpdateGoalInput {
  title?: string;
  description?: string;
  status?: GoalStatus;
  targetDate?: string;
  weight?: number;
  scoreOverride?: number | null;
  sortOrder?: number;
}

export interface CreateMetricInput {
  goalId: string;
  name: string;
  description?: string;
  type: MetricType;
  unit?: string;
  targetValue: number;
  currentValue?: number;
  aggregation?: Aggregation;
  dataSource?: DataSource;
  externalMetricKey?: string;
  weight?: number;
}

export interface UpdateMetricInput {
  name?: string;
  description?: string;
  unit?: string;
  targetValue?: number;
  aggregation?: Aggregation;
  weight?: number;
}

export interface CreateMetricEntryInput {
  value: number;
  recordedAt?: string;
  source?: EntrySource;
  rawPayload?: Record<string, unknown>;
}

export interface UpdateSettingsInput {
  categoryWeights?: Record<Category, number>;
  ownMetricInfluence?: number;
  emailNotifications?: boolean;
  notificationEmail?: string;
  weeklyReportEnabled?: boolean;
  theme?: string;
}

// Category weights type
export type CategoryWeights = Record<string, number>;
