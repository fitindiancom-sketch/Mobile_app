import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ApiError, useLogin } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";

export default function LoginScreen() {
  const colors = useColors();
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useLogin({
    mutation: {
      onSuccess: async (data) => {
        await signIn(data.token, data.client);
      },
      onError: (err: ApiError) => {
        const detail =
          (err.data as { error?: string } | null)?.error ?? "Login failed. Please try again.";
        setError(detail);
      },
    },
  });

  function fillDemo() {
    setIdentifier("demo@dietit.app");
    setPassword("demo123");
    setError(null);
  }

  function submit() {
    setError(null);
    if (!identifier.trim() || !password.trim()) {
      setError("Enter your email/phone and password");
      return;
    }
    login.mutate({ data: { identifier: identifier.trim(), password } });
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.brandCircle, { backgroundColor: colors.primary }]}>
          <Feather name="heart" color="#fff" size={32} />
        </View>
        <Text style={[styles.brandTitle, { color: colors.foreground }]}>Dietit</Text>
        <Text style={[styles.brandSubtitle, { color: colors.mutedForeground }]}>
          Your personal nutrition companion
        </Text>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.foreground }]}>Email or phone</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            placeholder="you@example.com or 9999999999"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={identifier}
            onChangeText={setIdentifier}
          />

          <Text style={[styles.label, { color: colors.foreground, marginTop: 16 }]}>Password</Text>
          <View style={[styles.passwordRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <TextInput
              style={[styles.passwordInput, { color: colors.foreground }]}
              placeholder="Enter your password"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={10}>
              <Feather
                name={showPassword ? "eye-off" : "eye"}
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
          </View>

          {error ? (
            <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={login.isPending}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.primary,
                opacity: pressed || login.isPending ? 0.85 : 1,
              },
            ]}
          >
            {login.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
                Sign in
              </Text>
            )}
          </Pressable>

          <Pressable onPress={fillDemo} style={styles.demoBtn}>
            <Text style={[styles.demoText, { color: colors.primary }]}>
              Use demo account
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.foot, { color: colors.mutedForeground }]}>
          Demo: demo@dietit.app · demo123
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
    alignItems: "stretch",
  },
  brandCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  brandSubtitle: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 32,
    fontFamily: "Inter_400Regular",
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  button: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  demoBtn: { marginTop: 12, alignItems: "center", paddingVertical: 6 },
  demoText: { fontSize: 14, fontWeight: "500", fontFamily: "Inter_500Medium" },
  error: {
    marginTop: 12,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  foot: {
    marginTop: 18,
    fontSize: 12,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
});
