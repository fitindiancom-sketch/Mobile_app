import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import {
  ApiError,
  getGetDashboardQueryKey,
  getListMyProgressQueryKey,
  useCreateProgressLog,
  useListMyProgress,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import { Screen } from "@/components/Screen";
import { Card } from "@/components/Card";

export default function ProgressScreen() {
  const colors = useColors();
  const qc = useQueryClient();
  const list = useListMyProgress();
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useCreateProgressLog({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMyProgressQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        setWeight("");
      },
      onError: (e: ApiError) => {
        const m = (e.data as { error?: string } | null)?.error ?? "Failed to log weight";
        setError(m);
      },
    },
  });

  const sorted = useMemo(() => {
    const rows = (list.data ?? []).slice();
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    return rows;
  }, [list.data]);

  const stats = useMemo(() => {
    if (sorted.length === 0)
      return { min: null as number | null, max: null as number | null, avg: null as number | null, latest: null as number | null };
    const w = sorted.map((r) => r.weightKg);
    const min = Math.min(...w);
    const max = Math.max(...w);
    const avg = w.reduce((a, b) => a + b, 0) / w.length;
    return { min, max, avg, latest: w[w.length - 1]! };
  }, [sorted]);

  function submit() {
    setError(null);
    const num = Number(weight.replace(",", "."));
    if (!Number.isFinite(num) || num <= 0 || num > 500) {
      setError("Enter a valid weight in kg");
      return;
    }
    create.mutate({
      data: { date: new Date().toISOString().slice(0, 10), weightKg: num },
    });
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen>
        <Text style={[styles.h1, { color: colors.foreground }]}>Progress</Text>
        <Text style={[styles.h2, { color: colors.mutedForeground }]}>
          Track your weight over time
        </Text>

        <Card style={{ marginTop: 16 }}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Log today's weight</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={weight}
              onChangeText={setWeight}
              placeholder="e.g. 72.4"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.background },
              ]}
            />
            <Text style={[styles.kg, { color: colors.mutedForeground }]}>kg</Text>
            <Pressable
              onPress={submit}
              disabled={create.isPending}
              style={({ pressed }) => [
                styles.logBtn,
                { backgroundColor: colors.primary, opacity: pressed || create.isPending ? 0.85 : 1 },
              ]}
            >
              {create.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={[styles.logBtnText, { color: colors.primaryForeground }]}>Log</Text>
              )}
            </Pressable>
          </View>
          {error ? (
            <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
          ) : null}
        </Card>

        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Weight chart</Text>
          {list.isLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
          ) : sorted.length < 2 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              Log at least 2 entries to see your trend.
            </Text>
          ) : (
            <WeightChart data={sorted} colors={colors} />
          )}

          {stats.latest !== null ? (
            <View style={styles.statsRow}>
              <Stat label="Latest" value={`${stats.latest.toFixed(1)} kg`} colors={colors} />
              <Stat label="Min" value={`${stats.min!.toFixed(1)} kg`} colors={colors} />
              <Stat label="Avg" value={`${stats.avg!.toFixed(1)} kg`} colors={colors} />
              <Stat label="Max" value={`${stats.max!.toFixed(1)} kg`} colors={colors} />
            </View>
          ) : null}
        </Card>

        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Recent entries</Text>
          {sorted.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No entries yet.</Text>
          ) : (
            sorted
              .slice()
              .reverse()
              .slice(0, 8)
              .map((row) => (
                <View
                  key={row.id}
                  style={[styles.row, { borderBottomColor: colors.border }]}
                >
                  <View>
                    <Text style={[styles.rowDate, { color: colors.foreground }]}>
                      {formatDate(row.date)}
                    </Text>
                    {row.notes ? (
                      <Text style={[styles.rowNotes, { color: colors.mutedForeground }]}>
                        {row.notes}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.rowWeight, { color: colors.primary }]}>
                    {row.weightKg.toFixed(1)} kg
                  </Text>
                </View>
              ))
          )}
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Stat({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

function WeightChart({
  data,
  colors,
}: {
  data: { date: string; weightKg: number }[];
  colors: ReturnType<typeof useColors>;
}) {
  const W = 320;
  const H = 180;
  const PAD_X = 32;
  const PAD_Y = 24;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;

  const ws = data.map((d) => d.weightKg);
  const min = Math.min(...ws);
  const max = Math.max(...ws);
  const range = Math.max(0.5, max - min);
  const yMin = min - range * 0.1;
  const yMax = max + range * 0.1;

  const xFor = (i: number) =>
    PAD_X + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const yFor = (v: number) => PAD_Y + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  let path = "";
  data.forEach((d, i) => {
    const x = xFor(i);
    const y = yFor(d.weightKg);
    path += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  });

  const ticks = [yMin, (yMin + yMax) / 2, yMax];

  return (
    <View style={{ alignItems: "center", marginTop: 8 }}>
      <Svg width={W} height={H}>
        {ticks.map((t, i) => (
          <Line
            key={i}
            x1={PAD_X}
            x2={W - PAD_X}
            y1={yFor(t)}
            y2={yFor(t)}
            stroke={colors.border}
            strokeDasharray="4 4"
          />
        ))}
        {ticks.map((t, i) => (
          <SvgText
            key={`l-${i}`}
            x={PAD_X - 6}
            y={yFor(t) + 4}
            fontSize="10"
            textAnchor="end"
            fill={colors.mutedForeground}
          >
            {t.toFixed(1)}
          </SvgText>
        ))}
        <Path d={path.trim()} stroke={colors.primary} strokeWidth={2.5} fill="none" />
        {data.map((d, i) => (
          <Circle
            key={i}
            cx={xFor(i)}
            cy={yFor(d.weightKg)}
            r={3.5}
            fill={colors.primary}
          />
        ))}
        <SvgText
          x={PAD_X}
          y={H - 4}
          fontSize="10"
          fill={colors.mutedForeground}
        >
          {formatDateShort(data[0]!.date)}
        </SvgText>
        <SvgText
          x={W - PAD_X}
          y={H - 4}
          fontSize="10"
          textAnchor="end"
          fill={colors.mutedForeground}
        >
          {formatDateShort(data[data.length - 1]!.date)}
        </SvgText>
      </Svg>
    </View>
  );
}

function formatDate(d: string) {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
function formatDateShort(d: string) {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const styles = StyleSheet.create({
  h1: { fontSize: 24, fontFamily: "Inter_700Bold", paddingTop: 8 },
  h2: { fontSize: 13, marginTop: 2, fontFamily: "Inter_400Regular" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  kg: { fontSize: 14, fontFamily: "Inter_500Medium" },
  logBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  error: { marginTop: 8, fontSize: 13, fontFamily: "Inter_500Medium" },
  empty: { fontSize: 13, marginTop: 8, fontFamily: "Inter_400Regular" },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  stat: { alignItems: "center", flex: 1 },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  statValue: { fontSize: 14, fontFamily: "Inter_700Bold", marginTop: 2 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowDate: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  rowNotes: { fontSize: 11, marginTop: 2, fontFamily: "Inter_400Regular" },
  rowWeight: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
