import React from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { Screen } from "@/components/Screen";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/lib/auth";

export default function ProfileScreen() {
  const colors = useColors();
  const me = useGetMe();
  const { signOut } = useAuth();
  const logout = useLogout();

  if (me.isLoading) {
    return (
      <Screen scroll={false} contentStyle={{ alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (!me.data) {
    return (
      <Screen contentStyle={{ paddingTop: 40 }}>
        <Text style={{ color: colors.destructive, textAlign: "center" }}>
          Couldn't load your profile.
        </Text>
      </Screen>
    );
  }

  const c = me.data;
  const initials = c.name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function handleSignOut() {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          try {
            await logout.mutateAsync();
          } catch {
            // ignore — we sign out locally anyway
          }
          await signOut();
        },
      },
    ]);
  }

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{initials || "?"}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={[styles.name, { color: colors.foreground }]}>{c.name}</Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            {c.email ?? c.phone ?? ""}
          </Text>
          <View style={{ marginTop: 6 }}>
            <StatusBadge status={c.planStatus} />
          </View>
        </View>
      </View>

      <Card style={{ marginTop: 16 }}>
        <Text style={[styles.section, { color: colors.foreground }]}>Personal info</Text>
        <Row icon="user" label="Age" value={c.age ? `${c.age} yrs` : "—"} colors={colors} />
        <Row icon="bar-chart-2" label="Height" value={c.heightCm ? `${c.heightCm} cm` : "—"} colors={colors} />
        <Row icon="phone" label="Phone" value={c.phone ?? "—"} colors={colors} />
        <Row icon="mail" label="Email" value={c.email ?? "—"} colors={colors} last />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.section, { color: colors.foreground }]}>Goals</Text>
        <Row icon="target" label="Goal" value={c.goal ?? "—"} colors={colors} />
        <Row icon="coffee" label="Diet type" value={c.dietType ?? "—"} colors={colors} />
        <Row
          icon="flag"
          label="Start weight"
          value={c.startWeightKg ? `${c.startWeightKg} kg` : "—"}
          colors={colors}
        />
        <Row
          icon="activity"
          label="Current weight"
          value={c.currentWeightKg ? `${c.currentWeightKg} kg` : "—"}
          colors={colors}
        />
        <Row
          icon="award"
          label="Target weight"
          value={c.targetWeightKg ? `${c.targetWeightKg} kg` : "—"}
          colors={colors}
          last
        />
      </Card>

      <Pressable
        onPress={handleSignOut}
        style={({ pressed }) => [
          styles.signOut,
          {
            borderColor: colors.destructive,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign out</Text>
      </Pressable>

      <Text style={[styles.foot, { color: colors.mutedForeground }]}>Dietit v1.0</Text>
    </Screen>
  );
}

function Row({
  icon,
  label,
  value,
  colors,
  last = false,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  last?: boolean;
}) {
  return (
    <View
      style={[
        styles.row,
        { borderBottomColor: colors.border, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth },
      ]}
    >
      <Feather name={icon} size={16} color={colors.mutedForeground} style={{ width: 22 }} />
      <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  name: { fontSize: 20, fontFamily: "Inter_700Bold" },
  sub: { fontSize: 13, marginTop: 2, fontFamily: "Inter_400Regular" },
  section: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  rowLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, marginLeft: 6 },
  rowValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  signOut: {
    marginTop: 16,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  foot: {
    marginTop: 14,
    fontSize: 11,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
});
