import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import {
  ApiError,
  getListMyPhotosQueryKey,
  useCreateMealPhoto,
  useListMyPhotos,
  type MealType,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useColors } from "@/hooks/useColors";
import { Screen } from "@/components/Screen";
import { Card } from "@/components/Card";
import { uploadFileToObjectStorage } from "@/lib/upload";

const MEAL_OPTIONS: { value: MealType; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { value: "breakfast", label: "Breakfast", icon: "sunrise" },
  { value: "lunch", label: "Lunch", icon: "sun" },
  { value: "dinner", label: "Dinner", icon: "moon" },
];

export default function UploadScreen() {
  const colors = useColors();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<MealType>("breakfast");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const todayPhotos = useListMyPhotos({ date: today, limit: 20 });

  const createPhoto = useCreateMealPhoto({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMyPhotosQueryKey({ date: today, limit: 20 }) });
        qc.invalidateQueries({ queryKey: getListMyPhotosQueryKey() });
      },
    },
  });

  async function handleAsset(asset: ImagePicker.ImagePickerAsset) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const objectPath = await uploadFileToObjectStorage({
        uri: asset.uri,
        mimeType: asset.mimeType ?? "image/jpeg",
        fileName: asset.fileName ?? `meal-${Date.now()}.jpg`,
      });
      await createPhoto.mutateAsync({
        data: {
          mealType: selected,
          date: today,
          objectPath,
        },
      });
    } catch (e) {
      let msg: string | undefined;
      if (e instanceof ApiError) {
        msg = (e.data as { error?: string } | null)?.error ?? e.message;
      } else if (e instanceof Error) {
        msg = e.message;
      }
      setErrorMsg(msg ?? "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function pickFromGallery() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Allow photo library access to upload meals.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });
    if (res.canceled || !res.assets[0]) return;
    await handleAsset(res.assets[0]);
  }

  async function takePhoto() {
    if (Platform.OS === "web") {
      // Web fallback: just open the file picker (no separate camera)
      pickFromGallery();
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Allow camera access to take meal photos.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });
    if (res.canceled || !res.assets[0]) return;
    await handleAsset(res.assets[0]);
  }

  return (
    <Screen>
      <Text style={[styles.h1, { color: colors.foreground }]}>Upload meal</Text>
      <Text style={[styles.h2, { color: colors.mutedForeground }]}>
        Help your dietitian track your day
      </Text>

      <Card style={{ marginTop: 16 }}>
        <Text style={[styles.label, { color: colors.foreground }]}>Which meal?</Text>
        <View style={styles.mealRow}>
          {MEAL_OPTIONS.map((m) => {
            const active = m.value === selected;
            return (
              <Pressable
                key={m.value}
                onPress={() => setSelected(m.value)}
                style={[
                  styles.mealBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Feather
                  name={m.icon}
                  size={18}
                  color={active ? colors.primaryForeground : colors.foreground}
                />
                <Text
                  style={[
                    styles.mealLabel,
                    { color: active ? colors.primaryForeground : colors.foreground },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Pressable
            disabled={busy}
            onPress={takePhoto}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed || busy ? 0.85 : 1,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="camera" size={18} color={colors.primaryForeground} />
                <Text style={[styles.actionText, { color: colors.primaryForeground }]}>
                  Take photo
                </Text>
              </>
            )}
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={pickFromGallery}
            style={({ pressed }) => [
              styles.actionBtnSecondary,
              {
                borderColor: colors.primary,
                opacity: pressed || busy ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="image" size={18} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.primary }]}>From gallery</Text>
          </Pressable>
        </View>
        {errorMsg ? (
          <Text style={[styles.error, { color: colors.destructive }]}>{errorMsg}</Text>
        ) : null}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <View style={styles.cardHeader}>
          <Feather name="image" size={16} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Today's uploads</Text>
        </View>
        {todayPhotos.isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (todayPhotos.data ?? []).length === 0 ? (
          <Text style={[styles.empty, { color: colors.mutedForeground }]}>
            No uploads yet today.
          </Text>
        ) : (
          <View style={styles.grid}>
            {(todayPhotos.data ?? []).map((p) => (
              <View key={p.id} style={styles.gridTile}>
                <Image source={{ uri: p.photoUrl }} style={styles.gridImg} />
                <Text style={[styles.gridLabel, { color: colors.mutedForeground }]}>
                  {p.mealType}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 24, fontFamily: "Inter_700Bold", paddingTop: 8 },
  h2: { fontSize: 13, marginTop: 2, fontFamily: "Inter_400Regular" },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  mealRow: { flexDirection: "row", gap: 8 },
  mealBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
  },
  mealLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  error: {
    marginTop: 12,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gridTile: { width: "31%" },
  gridImg: { width: "100%", aspectRatio: 1, borderRadius: 10, backgroundColor: "#eee" },
  gridLabel: { fontSize: 11, marginTop: 4, textAlign: "center", fontFamily: "Inter_500Medium" },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
