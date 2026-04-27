import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetMyDietPlan, type MealType } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { Screen } from "@/components/Screen";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";

const MEAL_LABEL: Record<MealType, string> = {
  morning: "Morning",
  breakfast: "Breakfast",
  mid_meal: "Mid Meal",
  lunch: "Lunch",
  evening: "Evening",
  dinner: "Dinner",
  optional: "Optional",
};

export default function PlanScreen() {
  const colors = useColors();
  const q = useGetMyDietPlan();

  if (q.isLoading) {
    return (
      <Screen scroll={false} contentStyle={{ alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (q.isError || !q.data) {
    return (
      <Screen contentStyle={{ paddingTop: 40 }}>
        <Text style={{ color: colors.destructive, textAlign: "center" }}>
          Couldn't load your diet plan.
        </Text>
      </Screen>
    );
  }

  const plan = q.data;

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: colors.foreground }]}>Diet Plan</Text>
          <Text style={[styles.h2, { color: colors.mutedForeground }]}>
            Personalised by your dietitian
          </Text>
        </View>
        <StatusBadge status={plan.status} />
      </View>

      <View style={styles.gridRow}>
        <View style={styles.col}>
          <Card>
            <CardHeading icon="check-circle" label="Must Do" colors={colors} />
            {plan.mustDo.length === 0 ? (
              <EmptyText colors={colors} />
            ) : (
              plan.mustDo.map((item, idx) => (
                <BulletLine key={idx} text={item} colors={colors} />
              ))
            )}
          </Card>

          <Card style={{ marginTop: 12 }}>
            <CardHeading icon="grid" label="Vegetables" colors={colors} />
            {plan.vegetables.length === 0 ? (
              <EmptyText colors={colors} />
            ) : (
              <View style={styles.chipWrap}>
                {plan.vegetables.map((v, idx) => (
                  <Chip key={idx} label={v} colors={colors} tone="vegetable" />
                ))}
              </View>
            )}
          </Card>

          <Card style={{ marginTop: 12 }}>
            <CardHeading icon="droplet" label="Fruits" colors={colors} />
            {plan.fruits.length === 0 ? (
              <EmptyText colors={colors} />
            ) : (
              <View style={styles.chipWrap}>
                {plan.fruits.map((v, idx) => (
                  <Chip key={idx} label={v} colors={colors} tone="fruit" />
                ))}
              </View>
            )}
          </Card>

          <Card style={{ marginTop: 12 }}>
            <CardHeading icon="cloud-drizzle" label="Water" colors={colors} />
            <Text style={[styles.waterText, { color: colors.foreground }]}>
              {plan.waterIntakeLiters
                ? `${plan.waterIntakeLiters.toFixed(1)} L per day`
                : "Stay hydrated through the day"}
            </Text>
            <Text style={[styles.waterSub, { color: colors.mutedForeground }]}>
              Sip a glass before each meal.
            </Text>
          </Card>
        </View>

        <View style={styles.col}>
          {plan.sections.length === 0 ? (
            <Card>
              <Text style={[styles.empty, { color: colors.mutedForeground }]}>
                Your dietitian hasn't shared a meal schedule yet.
              </Text>
            </Card>
          ) : (
            plan.sections.map((s, idx) => (
              <Card key={idx} style={idx === 0 ? undefined : { marginTop: 12 }}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                    {MEAL_LABEL[s.mealType]}
                  </Text>
                  {s.time ? (
                    <Text style={[styles.sectionTime, { color: colors.primary }]}>{s.time}</Text>
                  ) : null}
                </View>
                {s.items.length === 0 ? (
                  <EmptyText colors={colors} />
                ) : (
                  s.items.map((it, i) => (
                    <View key={i} style={styles.itemRow}>
                      <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemTitle, { color: colors.foreground }]}>
                          {it.title}
                        </Text>
                        {it.description ? (
                          <Text style={[styles.itemDesc, { color: colors.mutedForeground }]}>
                            {it.description}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </Card>
            ))
          )}
        </View>
      </View>
    </Screen>
  );
}

function CardHeading({
  icon,
  label,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.cardHeader}>
      <Feather name={icon} size={16} color={colors.primary} />
      <Text style={[styles.cardTitle, { color: colors.foreground, marginLeft: 6 }]}>{label}</Text>
    </View>
  );
}

function BulletLine({ text, colors }: { text: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.bulletRow}>
      <View style={[styles.dotPrimary, { backgroundColor: colors.primary }]} />
      <Text style={[styles.bulletText, { color: colors.foreground }]}>{text}</Text>
    </View>
  );
}

function Chip({
  label,
  colors,
  tone,
}: {
  label: string;
  colors: ReturnType<typeof useColors>;
  tone: "vegetable" | "fruit";
}) {
  const palette =
    tone === "vegetable"
      ? { bg: colors.accent, fg: colors.accentForeground }
      : { bg: "#fef3c7", fg: "#92400e" };
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <Text style={[styles.chipText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

function EmptyText({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <Text style={[styles.empty, { color: colors.mutedForeground }]}>Nothing here yet.</Text>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 12,
  },
  h1: { fontSize: 24, fontFamily: "Inter_700Bold" },
  h2: { fontSize: 13, marginTop: 2, fontFamily: "Inter_400Regular" },
  gridRow: { flexDirection: "row", gap: 10 },
  col: { flex: 1 },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 4 },
  dotPrimary: { width: 6, height: 6, borderRadius: 3, marginTop: 7, marginRight: 8 },
  bulletText: { flex: 1, fontSize: 13, lineHeight: 18, fontFamily: "Inter_400Regular" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  waterText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  waterSub: { fontSize: 12, marginTop: 4, fontFamily: "Inter_400Regular" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  sectionTime: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  itemRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 4 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7, marginRight: 8 },
  itemTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  itemDesc: { fontSize: 12, marginTop: 2, fontFamily: "Inter_400Regular" },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
