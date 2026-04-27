import { db, clientsTable, dietPlansTable, dietPlanMealsTable, progressLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";
import { logger } from "./logger";

type SeedClient = {
  name: string;
  email: string;
  phone: string;
  password: string;
  age: number;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  goal: string;
  dietType: string;
  planStatus: "not_started" | "active" | "stopped" | "not_responding" | "completed" | "renewal_due";
  withPlan: boolean;
  progressLogs?: Array<{ date: string; weightKg: number; notes?: string }>;
};

const SEED_CLIENTS: SeedClient[] = [
  {
    name: "Priya Sharma",
    email: "priya@dietit.app",
    phone: "9000000001",
    password: "dietit123",
    age: 32,
    heightCm: 165,
    startWeightKg: 78.0,
    currentWeightKg: 73.4,
    targetWeightKg: 65.0,
    goal: "Weight loss",
    dietType: "Vegetarian",
    planStatus: "active",
    withPlan: true,
    progressLogs: progressTrend(78.0, 73.4, 14),
  },
  {
    name: "Arjun Mehta",
    email: "arjun@dietit.app",
    phone: "9000000002",
    password: "dietit123",
    age: 28,
    heightCm: 178,
    startWeightKg: 68.0,
    currentWeightKg: 71.2,
    targetWeightKg: 75.0,
    goal: "Lean muscle gain",
    dietType: "Non-vegetarian",
    planStatus: "active",
    withPlan: true,
    progressLogs: progressTrend(68.0, 71.2, 12),
  },
  {
    name: "Demo Client",
    email: "demo@dietit.app",
    phone: "1234567890",
    password: "demo123",
    age: 30,
    heightCm: 170,
    startWeightKg: 80.0,
    currentWeightKg: 76.5,
    targetWeightKg: 70.0,
    goal: "Healthy lifestyle",
    dietType: "Vegetarian",
    planStatus: "active",
    withPlan: true,
    progressLogs: progressTrend(80.0, 76.5, 10),
  },
];

function progressTrend(start: number, end: number, points: number) {
  const logs: Array<{ date: string; weightKg: number; notes?: string }> = [];
  const today = new Date();
  for (let i = points - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const t = (points - 1 - i) / Math.max(1, points - 1);
    const w = +(start + (end - start) * t + (Math.random() - 0.5) * 0.4).toFixed(2);
    logs.push({ date: d.toISOString().slice(0, 10), weightKg: w });
  }
  return logs;
}

const PLAN_TEMPLATE = {
  mustDo: [
    "Wake up by 6:30 AM and start with warm lemon water",
    "Walk for 30 minutes after lunch and dinner",
    "Avoid sugar, fried food, and packaged snacks",
    "Sleep by 10:30 PM, keep phones away 30 min before bed",
    "Practice mindful eating — chew each bite 20 times",
  ],
  vegetables: [
    "Spinach",
    "Bottle gourd",
    "Cabbage",
    "Cauliflower",
    "Broccoli",
    "Carrot",
    "Cucumber",
    "Bell peppers",
    "Tomato",
    "Beans",
    "Pumpkin",
    "Radish",
  ],
  fruits: [
    "Apple",
    "Papaya",
    "Guava",
    "Orange",
    "Pomegranate",
    "Berries",
    "Pear",
    "Watermelon",
  ],
  waterIntakeLiters: 3.0,
  sections: [
    {
      mealType: "morning" as const,
      time: "06:30",
      items: [
        { title: "Warm lemon water", description: "1 glass with 1/2 lemon" },
        { title: "Soaked almonds", description: "5 almonds + 2 walnuts" },
      ],
    },
    {
      mealType: "breakfast" as const,
      time: "08:30",
      items: [
        { title: "Vegetable oats", description: "1 bowl with mixed veggies" },
        { title: "Boiled egg / paneer", description: "2 egg whites or 50g paneer" },
        { title: "Green tea", description: "1 cup, no sugar" },
      ],
    },
    {
      mealType: "mid_meal" as const,
      time: "11:00",
      items: [
        { title: "Seasonal fruit", description: "1 apple or 1 cup papaya" },
        { title: "Buttermilk", description: "1 glass, lightly salted" },
      ],
    },
    {
      mealType: "lunch" as const,
      time: "13:30",
      items: [
        { title: "Multigrain roti", description: "2 medium" },
        { title: "Dal", description: "1 bowl, low oil" },
        { title: "Mixed sabzi", description: "1 katori" },
        { title: "Salad", description: "Cucumber, carrot, beetroot" },
        { title: "Curd", description: "1 small bowl" },
      ],
    },
    {
      mealType: "evening" as const,
      time: "17:00",
      items: [
        { title: "Green tea / herbal tea", description: "1 cup" },
        { title: "Roasted chana", description: "1 small fistful" },
      ],
    },
    {
      mealType: "dinner" as const,
      time: "20:00",
      items: [
        { title: "Vegetable soup", description: "1 bowl" },
        { title: "Quinoa / millet khichdi", description: "1 bowl" },
        { title: "Sauteed greens", description: "Spinach or methi" },
      ],
    },
    {
      mealType: "optional" as const,
      time: "21:30",
      items: [
        { title: "Turmeric milk", description: "1 cup if hungry" },
      ],
    },
  ],
};

export async function seedDatabase() {
  for (const c of SEED_CLIENTS) {
    const existing = await db
      .select()
      .from(clientsTable)
      .where(eq(clientsTable.email, c.email))
      .limit(1);

    let clientId: string;
    if (existing[0]) {
      clientId = existing[0].id;
      await db
        .update(clientsTable)
        .set({
          passwordHash: hashPassword(c.password),
          phone: c.phone,
          age: c.age,
          heightCm: String(c.heightCm),
          startWeightKg: String(c.startWeightKg),
          currentWeightKg: String(c.currentWeightKg),
          targetWeightKg: String(c.targetWeightKg),
          goal: c.goal,
          dietType: c.dietType,
          planStatus: c.planStatus,
          updatedAt: new Date(),
        })
        .where(eq(clientsTable.id, clientId));
    } else {
      const [created] = await db
        .insert(clientsTable)
        .values({
          name: c.name,
          email: c.email,
          phone: c.phone,
          passwordHash: hashPassword(c.password),
          age: c.age,
          heightCm: String(c.heightCm),
          startWeightKg: String(c.startWeightKg),
          currentWeightKg: String(c.currentWeightKg),
          targetWeightKg: String(c.targetWeightKg),
          goal: c.goal,
          dietType: c.dietType,
          planStatus: c.planStatus,
        })
        .returning();
      clientId = created!.id;
    }

    if (c.withPlan) {
      const plans = await db
        .select()
        .from(dietPlansTable)
        .where(eq(dietPlansTable.clientId, clientId))
        .limit(1);

      let planId: string;
      if (plans[0]) {
        planId = plans[0].id;
        await db
          .update(dietPlansTable)
          .set({
            status: c.planStatus === "not_started" ? "active" : c.planStatus,
            mustDo: PLAN_TEMPLATE.mustDo,
            vegetables: PLAN_TEMPLATE.vegetables,
            fruits: PLAN_TEMPLATE.fruits,
            waterIntakeLiters: String(PLAN_TEMPLATE.waterIntakeLiters),
            startDate: new Date().toISOString().slice(0, 10),
          })
          .where(eq(dietPlansTable.id, planId));
        await db.delete(dietPlanMealsTable).where(eq(dietPlanMealsTable.planId, planId));
      } else {
        const [createdPlan] = await db
          .insert(dietPlansTable)
          .values({
            clientId,
            status: c.planStatus === "not_started" ? "active" : c.planStatus,
            startDate: new Date().toISOString().slice(0, 10),
            mustDo: PLAN_TEMPLATE.mustDo,
            vegetables: PLAN_TEMPLATE.vegetables,
            fruits: PLAN_TEMPLATE.fruits,
            waterIntakeLiters: String(PLAN_TEMPLATE.waterIntakeLiters),
          })
          .returning();
        planId = createdPlan!.id;
      }

      let order = 0;
      for (const s of PLAN_TEMPLATE.sections) {
        await db.insert(dietPlanMealsTable).values({
          planId,
          mealType: s.mealType,
          time: s.time,
          sortOrder: order++,
          items: s.items,
        });
      }
    }

    if (c.progressLogs?.length) {
      await db.delete(progressLogsTable).where(eq(progressLogsTable.clientId, clientId));
      for (const p of c.progressLogs) {
        await db.insert(progressLogsTable).values({
          clientId,
          date: p.date,
          weightKg: String(p.weightKg),
          notes: p.notes ?? null,
        });
      }
    }
  }
  logger.info({ count: SEED_CLIENTS.length }, "Seeded clients");
}

export const SEED_CREDENTIALS = SEED_CLIENTS.map((c) => ({
  name: c.name,
  email: c.email,
  phone: c.phone,
  password: c.password,
}));
