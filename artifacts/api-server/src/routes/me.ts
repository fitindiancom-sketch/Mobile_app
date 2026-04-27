import { Router, type IRouter, type Request, type Response } from "express";
import {
  db,
  clientsTable,
  dietPlansTable,
  dietPlanMealsTable,
  mealPhotosTable,
  progressLogsTable,
} from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  CreateMealPhotoBody,
  CreateProgressLogBody,
  UpdateMeBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import {
  serializeClient,
  serializeDietPlan,
  serializeMealPhoto,
  serializeProgressLog,
  type SerializedSection,
} from "./serialize";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/me", async (req: Request, res: Response) => {
  res.json(serializeClient(req.authClient!));
});

router.patch("/me", async (req: Request, res: Response) => {
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const u = parsed.data;
  const update: Record<string, unknown> = { updatedAt: new Date() };
  if (u.name !== undefined) update["name"] = u.name;
  if (u.age !== undefined) update["age"] = u.age;
  if (u.heightCm !== undefined) update["heightCm"] = String(u.heightCm);
  if (u.currentWeightKg !== undefined) update["currentWeightKg"] = String(u.currentWeightKg);
  if (u.targetWeightKg !== undefined) update["targetWeightKg"] = String(u.targetWeightKg);
  if (u.goal !== undefined) update["goal"] = u.goal;
  if (u.dietType !== undefined) update["dietType"] = u.dietType;

  const [updated] = await db
    .update(clientsTable)
    .set(update)
    .where(eq(clientsTable.id, req.clientId!))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(serializeClient(updated));
});

router.get("/me/diet-plan", async (req: Request, res: Response) => {
  const plans = await db
    .select()
    .from(dietPlansTable)
    .where(eq(dietPlansTable.clientId, req.clientId!))
    .orderBy(desc(dietPlansTable.createdAt))
    .limit(1);
  let plan = plans[0];

  if (!plan) {
    // Create an empty placeholder so the screen never breaks
    const [created] = await db
      .insert(dietPlansTable)
      .values({
        clientId: req.clientId!,
        status: "not_started",
        mustDo: [],
        vegetables: [],
        fruits: [],
      })
      .returning();
    plan = created!;
  }

  const meals = await db
    .select()
    .from(dietPlanMealsTable)
    .where(eq(dietPlanMealsTable.planId, plan.id));

  res.json(serializeDietPlan(plan, meals));
});

router.get("/me/photos", async (req: Request, res: Response) => {
  const dateParam = typeof req.query["date"] === "string" ? req.query["date"] : null;
  const limitParam = typeof req.query["limit"] === "string" ? Number(req.query["limit"]) : 50;
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 50;

  const where = dateParam
    ? and(eq(mealPhotosTable.clientId, req.clientId!), eq(mealPhotosTable.date, dateParam))
    : eq(mealPhotosTable.clientId, req.clientId!);

  const rows = await db
    .select()
    .from(mealPhotosTable)
    .where(where)
    .orderBy(desc(mealPhotosTable.createdAt))
    .limit(limit);

  res.json(rows.map(serializeMealPhoto));
});

router.post("/me/photos", async (req: Request, res: Response) => {
  const parsed = CreateMealPhotoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { mealType, date, objectPath, notes } = parsed.data;

  // Normalize objectPath to start with /objects/
  let normalized = objectPath;
  if (!normalized.startsWith("/objects/")) {
    if (normalized.startsWith("objects/")) {
      normalized = `/${normalized}`;
    } else {
      res.status(400).json({ error: "Invalid object path" });
      return;
    }
  }

  const dateStr = typeof date === "string" ? date : new Date(date).toISOString().slice(0, 10);

  const [row] = await db
    .insert(mealPhotosTable)
    .values({
      clientId: req.clientId!,
      mealType,
      date: dateStr,
      objectPath: normalized,
      notes: notes ?? null,
    })
    .returning();

  res.json(serializeMealPhoto(row!));
});

router.get("/me/progress", async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(progressLogsTable)
    .where(eq(progressLogsTable.clientId, req.clientId!))
    .orderBy(desc(progressLogsTable.date), desc(progressLogsTable.createdAt))
    .limit(180);
  res.json(rows.map(serializeProgressLog));
});

router.post("/me/progress", async (req: Request, res: Response) => {
  const parsed = CreateProgressLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { date, weightKg, notes } = parsed.data;
  const dateStr = typeof date === "string" ? date : new Date(date).toISOString().slice(0, 10);

  const [row] = await db
    .insert(progressLogsTable)
    .values({
      clientId: req.clientId!,
      date: dateStr,
      weightKg: String(weightKg),
      notes: notes ?? null,
    })
    .returning();

  // Sync currentWeight
  await db
    .update(clientsTable)
    .set({ currentWeightKg: String(weightKg), updatedAt: new Date() })
    .where(eq(clientsTable.id, req.clientId!));

  res.json(serializeProgressLog(row!));
});

router.get("/me/reminders", async (req: Request, res: Response) => {
  // Built from the active diet plan + plan status
  const plans = await db
    .select()
    .from(dietPlansTable)
    .where(eq(dietPlansTable.clientId, req.clientId!))
    .orderBy(desc(dietPlansTable.createdAt))
    .limit(1);
  const plan = plans[0];

  const reminders: Array<{ id: string; kind: string; title: string; body: string | null; time: string | null }> = [];

  if (plan) {
    const meals = await db
      .select()
      .from(dietPlanMealsTable)
      .where(eq(dietPlanMealsTable.planId, plan.id));

    for (const m of meals) {
      reminders.push({
        id: `meal-${m.id}`,
        kind: "meal",
        title: prettyMeal(m.mealType),
        body: m.items?.[0]?.title ?? null,
        time: m.time ?? null,
      });
    }

    if (plan.waterIntakeLiters) {
      reminders.push({
        id: `water-${plan.id}`,
        kind: "water",
        title: "Drink water",
        body: `Daily target: ${Number(plan.waterIntakeLiters)}L`,
        time: null,
      });
    }
  }

  reminders.push({
    id: `weight-today`,
    kind: "weight",
    title: "Log today's weight",
    body: "Tracking helps stay accountable",
    time: "08:00",
  });

  res.json(reminders);
});

router.get("/me/dashboard", async (req: Request, res: Response) => {
  const client = req.authClient!;
  const today = new Date().toISOString().slice(0, 10);

  const [photos, progress, plans] = await Promise.all([
    db
      .select()
      .from(mealPhotosTable)
      .where(and(eq(mealPhotosTable.clientId, client.id), eq(mealPhotosTable.date, today)))
      .orderBy(desc(mealPhotosTable.createdAt)),
    db
      .select()
      .from(progressLogsTable)
      .where(eq(progressLogsTable.clientId, client.id))
      .orderBy(desc(progressLogsTable.date))
      .limit(30),
    db
      .select()
      .from(dietPlansTable)
      .where(eq(dietPlansTable.clientId, client.id))
      .orderBy(desc(dietPlansTable.createdAt))
      .limit(1),
  ]);

  let currentMeal: SerializedSection | null = null;
  let nextMeal: SerializedSection | null = null;

  const plan = plans[0];
  if (plan) {
    const meals = await db
      .select()
      .from(dietPlanMealsTable)
      .where(eq(dietPlanMealsTable.planId, plan.id));
    const sortedMeals = meals.slice().sort((a, b) => a.sortOrder - b.sortOrder);
    const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

    let activeIdx = -1;
    for (let i = 0; i < sortedMeals.length; i++) {
      const t = parseTime(sortedMeals[i]!.time);
      if (t !== null && t <= nowMinutes) activeIdx = i;
    }
    if (activeIdx >= 0) {
      const m = sortedMeals[activeIdx]!;
      currentMeal = { mealType: m.mealType, time: m.time ?? null, items: m.items ?? [] };
    }
    if (activeIdx + 1 < sortedMeals.length) {
      const m = sortedMeals[activeIdx + 1]!;
      nextMeal = { mealType: m.mealType, time: m.time ?? null, items: m.items ?? [] };
    } else if (activeIdx === -1 && sortedMeals[0]) {
      const m = sortedMeals[0]!;
      nextMeal = { mealType: m.mealType, time: m.time ?? null, items: m.items ?? [] };
    }
  }

  const start = client.startWeightKg ? Number(client.startWeightKg) : null;
  const current = client.currentWeightKg ? Number(client.currentWeightKg) : null;
  const target = client.targetWeightKg ? Number(client.targetWeightKg) : null;
  const change = start !== null && current !== null ? +(current - start).toFixed(2) : null;
  let progressPercent: number | null = null;
  if (start !== null && current !== null && target !== null && start !== target) {
    const total = Math.abs(start - target);
    const done = Math.abs(start - current);
    progressPercent = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  }

  res.json({
    client: serializeClient(client),
    progress: {
      startWeightKg: start,
      currentWeightKg: current,
      targetWeightKg: target,
      changeKg: change,
      progressPercent,
    },
    todayPhotos: photos.map(serializeMealPhoto),
    recentProgress: progress.map(serializeProgressLog),
    currentMeal,
    nextMeal,
  });
});

function parseTime(t: string | null | undefined): number | null {
  if (!t) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function prettyMeal(meal: string): string {
  const map: Record<string, string> = {
    morning: "Morning",
    breakfast: "Breakfast",
    mid_meal: "Mid Meal",
    lunch: "Lunch",
    evening: "Evening",
    dinner: "Dinner",
    optional: "Optional",
  };
  return map[meal] ?? meal;
}

export default router;
