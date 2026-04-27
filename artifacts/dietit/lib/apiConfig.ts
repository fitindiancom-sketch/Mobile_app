import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

export const TOKEN_KEY = "dietit.auth.token";

let cachedToken: string | null | undefined;

export async function getStoredToken(): Promise<string | null> {
  if (cachedToken !== undefined) return cachedToken;
  try {
    const value = await AsyncStorage.getItem(TOKEN_KEY);
    cachedToken = value;
    return value;
  } catch {
    return null;
  }
}

export async function storeToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

function inferBaseUrl(): string {
  // EXPO_PUBLIC_API_URL overrides everything
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, "");

  // On web, the bundle is served by the Replit proxy: same origin
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") {
      return window.location.origin;
    }
    return "";
  }

  // On native, use the Replit dev domain when available
  const domain =
    process.env.EXPO_PUBLIC_DOMAIN ??
    (Constants.expoConfig?.extra as { domain?: string } | undefined)?.domain;
  if (domain) return `https://${domain}`;

  return "";
}

let configured = false;
export function configureApi() {
  if (configured) return;
  configured = true;
  setBaseUrl(inferBaseUrl());
  setAuthTokenGetter(() => getStoredToken());
}
