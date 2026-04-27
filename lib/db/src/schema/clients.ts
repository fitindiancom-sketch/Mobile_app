import {
  pgTable,
  text,
  uuid,
  integer,
  numeric,
  timestamp,
  date,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";

export const planStatusEnum = pgEnum("plan_status", [
  "not_started",
  "active",
  "stopped",
  "not_responding",
  "completed",
  "renewal_due",
]);

export const mealTypeEnum = pgEnum("meal_type", [
  "morning",
  "breakfast",
  "mid_meal",
  "lunch",
  "evening",
  "dinner",
  "optional",
]);

export const clientsTable = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").unique(),
  phone: text("phone").unique(),
  passwordHash: text("password_hash").notNull(),
  age: integer("age"),
  heightCm: numeric("height_cm", { precision: 5, scale: 2 }),
  startWeightKg: numeric("start_weight_kg", { precision: 6, scale: 2 }),
  currentWeightKg: numeric("current_weight_kg", { precision: 6, scale: 2 }),
  targetWeightKg: numeric("target_weight_kg", { precision: 6, scale: 2 }),
  goal: text("goal"),
  dietType: text("diet_type"),
  planStatus: planStatusEnum("plan_status").notNull().default("not_started"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Client = typeof clientsTable.$inferSelect;
export type InsertClient = typeof clientsTable.$inferInsert;

export const sessionsTable = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_client_idx").on(t.clientId)],
);

export const dietPlansTable = pgTable("diet_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clientsTable.id, { onDelete: "cascade" }),
  status: planStatusEnum("status").notNull().default("active"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  mustDo: jsonb("must_do").$type<string[]>().notNull().default([]),
  vegetables: jsonb("vegetables").$type<string[]>().notNull().default([]),
  fruits: jsonb("fruits").$type<string[]>().notNull().default([]),
  waterIntakeLiters: numeric("water_intake_liters", { precision: 4, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DietPlanRow = typeof dietPlansTable.$inferSelect;
export type InsertDietPlan = typeof dietPlansTable.$inferInsert;

export type MealItem = { title: string; description?: string | null; time?: string | null };

export const dietPlanMealsTable = pgTable(
  "diet_plan_meals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => dietPlansTable.id, { onDelete: "cascade" }),
    mealType: mealTypeEnum("meal_type").notNull(),
    time: text("time"),
    sortOrder: integer("sort_order").notNull().default(0),
    items: jsonb("items").$type<MealItem[]>().notNull().default([]),
  },
  (t) => [index("diet_plan_meals_plan_idx").on(t.planId)],
);

export type DietPlanMeal = typeof dietPlanMealsTable.$inferSelect;
export type InsertDietPlanMeal = typeof dietPlanMealsTable.$inferInsert;

export const mealPhotosTable = pgTable(
  "meal_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientsTable.id, { onDelete: "cascade" }),
    mealType: mealTypeEnum("meal_type").notNull(),
    date: date("date").notNull(),
    objectPath: text("object_path").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("meal_photos_client_date_idx").on(t.clientId, t.date),
  ],
);

export type MealPhotoRow = typeof mealPhotosTable.$inferSelect;
export type InsertMealPhoto = typeof mealPhotosTable.$inferInsert;

export const progressLogsTable = pgTable(
  "progress_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientsTable.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    weightKg: numeric("weight_kg", { precision: 6, scale: 2 }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("progress_logs_client_date_idx").on(t.clientId, t.date)],
);

export type ProgressLogRow = typeof progressLogsTable.$inferSelect;
export type InsertProgressLog = typeof progressLogsTable.$inferInsert;
