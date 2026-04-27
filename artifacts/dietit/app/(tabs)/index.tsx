import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetDashboard, type MealType } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";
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

export default function HomeScreen() {
  const colors = useColors();
  const { setClient } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const dashboard = useGetDashboard();

  React.useEffect(() => {
    if (dashboard.data?.client) setClient(dashboard.data.client);
  }, [dashboard.data?.client, setClient]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await dashboard.refetch();
    setRefreshing(false);
  }, [dashboard]);

  if (dashboard.isLoading) {
    return (
      <Screen scroll={false} contentStyle={{ alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <Screen contentStyle={{ paddingTop: 40 }}>
        <Text style={{ color: colors.destructive, textAlign: "center" }}>
          Couldn't load your dashboard. Pull down to try again.
        </Text>
      </Screen>
    );
  }

  const d = dashboard.data;
  const greeting = greetingForHour(new Date().getHours());
  const firstName = d.client.name.split(" ")[0] ?? d.client.name;

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.hi, { color: colors.mutedForeground }]}>{greeting},</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{firstName}</Text>
        </View>
        <StatusBadge status={d.client.planStatus} />
      </View>

      <Card style={{ marginTop: 16 }}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Your progress</Text>
        <View style={styles.progressRow}>
          <ProgressTile
            label="Start"
            value={d.progress.startWeightKg}
            unit="kg"
            color={colors.foreground}
          />
          <ProgressTile
            label="Current"
            value={d.progress.currentWeightKg}
            unit="kg"
            color={colors.primary}
            highlight
          />
          <ProgressTile
            label="Goal"
            value={d.progress.targetWeightKg}
            unit="kg"
            color={colors.foreground}
          />
        </View>

        {d.progress.changeKg !== null && d.progress.changeKg !== undefined ? (
          <View style={[styles.deltaPill, { backgroundColor: colors.secondary }]}>
            <Feather
              name={d.progress.changeKg < 0 ? "trending-down" : "trending-up"}
              size={14}
              color={colors.secondaryForeground}
            />
            <Text style={[styles.deltaText, { color: colors.secondaryForeground }]}>
              {Math.abs(d.progress.changeKg).toFixed(1)} kg{" "}
              {d.progress.changeKg < 0 ? "lost" : "gained"} so far
            </Text>
          </View>
        ) : null}

        {d.progress.progressPercent !== null && d.progress.progressPercent !== undefined ? (
          <>
            <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${d.progress.progressPercent}%`,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
              {d.progress.progressPercent}% to goal
            </Text>
          </>
        ) : null}
      </Card>

      {d.currentMeal ? (
        <Card style={{ marginTop: 12 }}>
          <View style={styles.cardHeader}>
            <Feather name="clock" size={16} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.foreground, marginLeft: 6 }]}>
              Current — {MEAL_LABEL[d.currentMeal.mealType]}
            </Text>
            {d.currentMeal.time ? (
              <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                {d.currentMeal.time}
              </Text>
            ) : null}
          </View>
          {d.currentMeal.items.map((it, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: colors.foreground }]}>{it.title}</Text>
                {it.description ? (
                  <Text style={[styles.itemDesc, { color: colors.mutedForeground }]}>
                    {it.description}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {d.nextMeal ? (
        <Card style={{ marginTop: 12 }}>
          <View style={styles.cardHeader}>
            <Feather name="arrow-right-circle" size={16} color={colors.mutedForeground} />
            <Text style={[styles.cardTitle, { color: colors.foreground, marginLeft: 6 }]}>
              Up next — {MEAL_LABEL[d.nextMeal.mealType]}
            </Text>
            {d.nextMeal.time ? (
              <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                {d.nextMeal.time}
              </Text>
            ) : null}
          </View>
          {d.nextMeal.items.slice(0, 2).map((it, idx) => (
            <Text key={idx} style={[styles.nextItem, { color: colors.mutedForeground }]}>
              • {it.title}
            </Text>
          ))}
        </Card>
      ) : null}

      <Card style={{ marginTop: 12 }}>
        <View style={styles.cardHeader}>
          <Feather name="image" size={16} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.foreground, marginLeft: 6 }]}>
            Today's meal photos
          </Text>
        </View>
        {d.todayPhotos.length === 0 ? (
          <Text style={[styles.empty, { color: colors.mutedForeground }]}>
            No photos uploaded today. Tap the Upload tab to share your meals.
          </Text>
        ) : (
          <View style={styles.photoGrid}>
            {d.todayPhotos.map((p) => (
              <View key={p.id} style={styles.photoTile}>
                <Image source={{ uri: p.photoUrl }} style={styles.photoImg} />
                <Text style={[styles.photoLabel, { color: colors.mutedForeground }]}>
                  {MEAL_LABEL[p.mealType] ?? p.mealType}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    </Screen>
  );
}

function ProgressTile({
  label,
  value,
  unit,
  color,
  highlight = false,
}: {
  label: string;
  value: number | null | undefined;
  unit: string;
  color: string;
  highlight?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: highlight ? colors.secondary : colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.tileValue, { color }]}>
        {value !== null && value !== undefined ? value.toFixed(1) : "—"}
        <Text style={[styles.tileUnit, { color: colors.mutedForeground }]}> {unit}</Text>
      </Text>
    </View>
  );
}

function greetingForHour(h: number) {
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  hi: { fontSize: 14, fontFamily: "Inter_400Regular" },
  name: { fontSize: 26, fontFamily: "Inter_700Bold", marginTop: 2 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  timeText: { marginLeft: "auto", fontSize: 13, fontFamily: "Inter_500Medium" },
  progressRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  tile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  tileLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4 },
  tileValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  tileUnit: { fontSize: 11, fontFamily: "Inter_400Regular" },
  deltaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 12,
  },
  deltaText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  progressBar: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 12,
  },
  progressFill: { height: "100%", borderRadius: 999 },
  progressLabel: {
    fontSize: 12,
    marginTop: 6,
    fontFamily: "Inter_500Medium",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 6,
  },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7, marginRight: 10 },
  itemTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  itemDesc: { fontSize: 12, marginTop: 2, fontFamily: "Inter_400Regular" },
  nextItem: { fontSize: 13, paddingVertical: 2, fontFamily: "Inter_400Regular" },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular" },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoTile: { width: "31%" },
  photoImg: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: "#eee",
  },
  photoLabel: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
  },
});
