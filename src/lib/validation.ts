import { z } from "zod";

export const CategorySchema = z.enum([
  "LIFE",
  "FINANCE",
  "CAREER",
  "PRODUCTIVITY",
  "HEALTH",
  "RELATIONSHIP",
]);

export const GoalStatusSchema = z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]);

export const MetricTypeSchema = z.enum([
  "NUMERIC",
  "BOOLEAN",
  "PERCENTAGE",
  "STREAK",
  "HEALTH_SYNC",
]);

export const AggregationSchema = z.enum([
  "LATEST",
  "AVERAGE_7D",
  "AVERAGE_30D",
  "SUM",
  "MIN",
  "MAX",
]);

export const DataSourceSchema = z.enum(["MANUAL", "WHOOP", "APPLE_HEALTH"]);

export const CreateGoalSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  category: CategorySchema,
  parentId: z.string().uuid().optional().nullable(),
  targetDate: z.string().datetime().optional().nullable(),
  weight: z.number().min(0).max(100).default(100),
  sortOrder: z.number().int().default(0),
});

export const UpdateGoalSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  status: GoalStatusSchema.optional(),
  targetDate: z.string().datetime().optional().nullable(),
  weight: z.number().min(0).max(100).optional(),
  scoreOverride: z.number().min(0).max(100).optional().nullable(),
  sortOrder: z.number().int().optional(),
});

export const CreateMetricSchema = z.object({
  goalId: z.string().uuid(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  type: MetricTypeSchema,
  unit: z.string().max(50).optional(),
  targetValue: z.number(),
  currentValue: z.number().default(0),
  aggregation: AggregationSchema.default("LATEST"),
  dataSource: DataSourceSchema.default("MANUAL"),
  externalMetricKey: z.string().optional().nullable(),
  weight: z.number().min(0).max(100).default(100),
});

export const UpdateMetricSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  unit: z.string().max(50).optional().nullable(),
  targetValue: z.number().optional(),
  aggregation: AggregationSchema.optional(),
  weight: z.number().min(0).max(100).optional(),
});

export const CreateMetricEntrySchema = z.object({
  value: z.number(),
  recordedAt: z.string().datetime().optional(),
  source: z.enum(["MANUAL", "WHOOP", "APPLE_HEALTH"]).default("MANUAL"),
  rawPayload: z.record(z.string(), z.unknown()).optional(),
});

export const UpdateSettingsSchema = z.object({
  categoryWeights: z
    .record(z.string(), z.number().min(0).max(100))
    .refine(
      (w) =>
        Math.abs(
          Object.values(w).reduce((sum: number, val: unknown) => sum + (val as number), 0) - 100
        ) < 0.01,
      "Category weights must sum to 100"
    )
    .optional(),
  ownMetricInfluence: z.number().min(0).max(1).optional(),
  emailNotifications: z.boolean().optional(),
  notificationEmail: z.string().email().optional().nullable(),
  weeklyReportEnabled: z.boolean().optional(),
  theme: z.string().optional(),
});

export const AppleHealthUploadSchema = z.object({
  metrics: z.array(
    z.object({
      key: z.string(),
      value: z.number(),
      unit: z.string().optional(),
      recordedAt: z.string().datetime(),
    })
  ),
});
