import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { PlanStatus } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

export function statusLabel(status: PlanStatus | string | null | undefined): string {
  switch (status) {
    case "active":
      return "Active";
    case "not_started":
      return "Not started";
    case "stopped":
      return "Stopped";
    case "not_responding":
      return "Not responding";
    case "completed":
      return "Completed";
    case "renewal_due":
      return "Renewal due";
    default:
      return "Unknown";
  }
}

export function StatusBadge({ status }: { status: PlanStatus | string | null | undefined }) {
  const colors = useColors();
  const palette = (() => {
    switch (status) {
      case "active":
        return { bg: colors.accent, fg: colors.accentForeground };
      case "completed":
        return { bg: "#dbeafe", fg: "#1e40af" };
      case "renewal_due":
        return { bg: "#fef3c7", fg: colors.warningForeground };
      case "stopped":
        return { bg: "#fee2e2", fg: "#991b1b" };
      case "not_responding":
        return { bg: "#fef3c7", fg: "#92400e" };
      case "not_started":
      default:
        return { bg: colors.muted, fg: colors.mutedForeground };
    }
  })();
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
});
