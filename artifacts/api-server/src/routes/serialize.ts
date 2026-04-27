import type {
  Client,
  DietPlanRow,
  DietPlanMeal,
  MealPhotoRow,
  ProgressLogRow,
  MealItem,
} from "@workspace/db";

function n(v: string | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const num = Number(v);
  return Number.isFinite(num) ? num : null;
}

export function serializeClient(c: Client) {
  return {
    id: c.id,
    name: c.name,
    email: c.email ?? null,
    phone: c.phone ?? null,
    age: c.age ?? null,
    heightCm: n(c.heightCm),
    currentWeightKg: n(c.currentWeightKg),
    targetWeightKg: n(c.targetWeightKg),
    startWeightKg: n(c.startWeightKg),
    goal: c.goal ?? null,
    dietType: c.dietType ?? null,
    planStatus: c.planStatus,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeMealPhoto(p: MealPhotoRow) {
  return {
    id: p.id,
    mealType: p.mealType,
    date: p.date,
    photoUrl: `/api/storage${p.objectPath}`,
    objectPath: p.objectPath,
    notes: p.notes ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

export function serializeProgressLog(p: ProgressLogRow) {
  return {
    id: p.id,
    date: p.date,
    weightKg: Number(p.weightKg),
    notes: p.notes ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

export type SerializedSection = {
  mealType: DietPlanMeal["mealType"];
  time: string | null;
  items: MealItem[];
};

export function serializeDietPlan(plan: DietPlanRow, meals: DietPlanMeal[]) {
  const sections: SerializedSection[] = meals
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((m) => ({
      mealType: m.mealType,
      time: m.time ?? null,
      items: m.items ?? [],
    }));

  return {
    id: plan.id,
    clientId: plan.clientId,
    status: plan.status,
    startDate: plan.startDate ?? null,
    endDate: plan.endDate ?? null,
    mustDo: plan.mustDo ?? [],
    vegetables: plan.vegetables ?? [],
    fruits: plan.fruits ?? [],
    waterIntakeLiters: n(plan.waterIntakeLiters),
    sections,
  };
}
