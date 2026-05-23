import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database…");

  // Settings
  await prisma.settings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      categoryWeights: {
        LIFE: 20,
        FINANCE: 20,
        CAREER: 20,
        PRODUCTIVITY: 15,
        HEALTH: 15,
        RELATIONSHIP: 10,
      },
      ownMetricInfluence: 0.3,
    },
    update: {},
  });

  // ── HEALTH ──────────────────────────────────────────────────
  const healthGoal = await prisma.goal.create({
    data: {
      title: "Optimize my physical health",
      description: "Build a strong, energetic body that supports everything else I do",
      category: "HEALTH",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
      targetDate: new Date("2026-12-31"),
    },
  });

  const fitnessGoal = await prisma.goal.create({
    data: {
      title: "Build consistent fitness routine",
      category: "HEALTH",
      parentId: healthGoal.id,
      depth: 1,
      weight: 60,
      sortOrder: 1,
      status: "ACTIVE",
    },
  });

  const sleepGoal = await prisma.goal.create({
    data: {
      title: "Improve sleep quality",
      category: "HEALTH",
      parentId: healthGoal.id,
      depth: 1,
      weight: 40,
      sortOrder: 2,
      status: "ACTIVE",
    },
  });

  // Metrics for fitness
  const workoutMetric = await prisma.metric.create({
    data: {
      goalId: fitnessGoal.id,
      name: "Workouts per week",
      type: "NUMERIC",
      unit: "sessions",
      targetValue: 4,
      currentValue: 3,
      aggregation: "AVERAGE_7D",
      weight: 70,
    },
  });

  const stepMetric = await prisma.metric.create({
    data: {
      goalId: fitnessGoal.id,
      name: "Daily steps",
      type: "NUMERIC",
      unit: "steps",
      targetValue: 10000,
      currentValue: 7500,
      aggregation: "AVERAGE_7D",
      weight: 30,
    },
  });

  // Metrics for sleep
  const sleepMetric = await prisma.metric.create({
    data: {
      goalId: sleepGoal.id,
      name: "Sleep duration",
      type: "NUMERIC",
      unit: "hours",
      targetValue: 8,
      currentValue: 7.2,
      aggregation: "AVERAGE_7D",
      weight: 50,
      dataSource: "WHOOP",
      externalMetricKey: "sleep_duration",
    },
  });

  const sleepQualityMetric = await prisma.metric.create({
    data: {
      goalId: sleepGoal.id,
      name: "Sleep performance",
      type: "PERCENTAGE",
      unit: "%",
      targetValue: 100,
      currentValue: 78,
      aggregation: "AVERAGE_7D",
      weight: 50,
      dataSource: "WHOOP",
      externalMetricKey: "sleep_performance",
    },
  });

  // ── FINANCE ──────────────────────────────────────────────────
  const financeGoal = await prisma.goal.create({
    data: {
      title: "Financial independence",
      description: "Build wealth that provides freedom and security",
      category: "FINANCE",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
      targetDate: new Date("2030-12-31"),
    },
  });

  const savingsGoal = await prisma.goal.create({
    data: {
      title: "Build emergency fund",
      category: "FINANCE",
      parentId: financeGoal.id,
      depth: 1,
      weight: 40,
      sortOrder: 1,
      status: "ACTIVE",
      targetDate: new Date("2026-06-30"),
    },
  });

  const investGoal = await prisma.goal.create({
    data: {
      title: "Monthly investment contributions",
      category: "FINANCE",
      parentId: financeGoal.id,
      depth: 1,
      weight: 60,
      sortOrder: 2,
      status: "ACTIVE",
    },
  });

  await prisma.metric.create({
    data: {
      goalId: savingsGoal.id,
      name: "Emergency fund balance",
      type: "NUMERIC",
      unit: "€",
      targetValue: 15000,
      currentValue: 8500,
      aggregation: "LATEST",
      weight: 100,
    },
  });

  await prisma.metric.create({
    data: {
      goalId: investGoal.id,
      name: "Monthly investment",
      type: "NUMERIC",
      unit: "€",
      targetValue: 500,
      currentValue: 400,
      aggregation: "AVERAGE_30D",
      weight: 100,
    },
  });

  // ── CAREER ──────────────────────────────────────────────────
  const careerGoal = await prisma.goal.create({
    data: {
      title: "Advance my tech career",
      description: "Become a senior engineer and grow my impact",
      category: "CAREER",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
      targetDate: new Date("2027-06-30"),
    },
  });

  await prisma.metric.create({
    data: {
      goalId: careerGoal.id,
      name: "Side projects shipped",
      type: "NUMERIC",
      unit: "projects",
      targetValue: 3,
      currentValue: 1,
      aggregation: "SUM",
      weight: 50,
    },
  });

  await prisma.metric.create({
    data: {
      goalId: careerGoal.id,
      name: "Skills learned",
      type: "NUMERIC",
      unit: "skills",
      targetValue: 5,
      currentValue: 2,
      aggregation: "SUM",
      weight: 50,
    },
  });

  // ── PRODUCTIVITY ─────────────────────────────────────────────
  const productivityGoal = await prisma.goal.create({
    data: {
      title: "Master deep work",
      description: "Create systems for focused, high-output days",
      category: "PRODUCTIVITY",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
    },
  });

  const deepWorkMetric = await prisma.metric.create({
    data: {
      goalId: productivityGoal.id,
      name: "Deep work hours/day",
      type: "NUMERIC",
      unit: "hours",
      targetValue: 4,
      currentValue: 2.5,
      aggregation: "AVERAGE_7D",
      weight: 60,
    },
  });

  const journalMetric = await prisma.metric.create({
    data: {
      goalId: productivityGoal.id,
      name: "Daily journaling",
      type: "STREAK",
      targetValue: 30,
      currentValue: 12,
      aggregation: "LATEST",
      weight: 40,
    },
  });

  // ── RELATIONSHIP ─────────────────────────────────────────────
  const relGoal = await prisma.goal.create({
    data: {
      title: "Nurture key relationships",
      description: "Invest time in the people who matter most",
      category: "RELATIONSHIP",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
    },
  });

  await prisma.metric.create({
    data: {
      goalId: relGoal.id,
      name: "Quality time with family/friends",
      type: "NUMERIC",
      unit: "hours/week",
      targetValue: 10,
      currentValue: 7,
      aggregation: "AVERAGE_7D",
      weight: 70,
    },
  });

  await prisma.metric.create({
    data: {
      goalId: relGoal.id,
      name: "Meaningful conversations",
      type: "NUMERIC",
      unit: "per week",
      targetValue: 5,
      currentValue: 3,
      aggregation: "AVERAGE_7D",
      weight: 30,
    },
  });

  // ── LIFE ─────────────────────────────────────────────────────
  const lifeGoal = await prisma.goal.create({
    data: {
      title: "Live intentionally",
      description: "Align daily actions with my core values and long-term vision",
      category: "LIFE",
      depth: 0,
      weight: 100,
      sortOrder: 1,
      status: "ACTIVE",
    },
  });

  await prisma.metric.create({
    data: {
      goalId: lifeGoal.id,
      name: "Weekly review completed",
      type: "BOOLEAN",
      targetValue: 1,
      currentValue: 1,
      aggregation: "LATEST",
      weight: 50,
    },
  });

  await prisma.metric.create({
    data: {
      goalId: lifeGoal.id,
      name: "Daily meditation",
      type: "STREAK",
      targetValue: 30,
      currentValue: 8,
      aggregation: "LATEST",
      weight: 50,
    },
  });

  // Seed some historical entries for trend data
  const now = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    await prisma.metricEntry.create({
      data: {
        metricId: workoutMetric.id,
        value: Math.random() > 0.3 ? 1 : 0,
        recordedAt: date,
        source: "MANUAL",
      },
    });

    await prisma.metricEntry.create({
      data: {
        metricId: sleepMetric.id,
        value: 6.5 + Math.random() * 2,
        recordedAt: date,
        source: "MANUAL",
      },
    });

    await prisma.metricEntry.create({
      data: {
        metricId: deepWorkMetric.id,
        value: 1.5 + Math.random() * 3,
        recordedAt: date,
        source: "MANUAL",
      },
    });

    // Historical life score snapshots
    await prisma.scoreSnapshot.create({
      data: {
        entityType: "life",
        entityId: "global",
        score: 55 + Math.random() * 20,
        recordedAt: date,
      },
    });
  }

  console.log("Seed complete!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
