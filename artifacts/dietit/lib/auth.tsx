import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Client } from "@workspace/api-client-react";
import { configureApi, getStoredToken, storeToken } from "./apiConfig";

type AuthState = {
  loading: boolean;
  token: string | null;
  client: Client | null;
};

type AuthContextValue = AuthState & {
  signIn: (token: string, client: Client) => Promise<void>;
  signOut: () => Promise<void>;
  setClient: (client: Client) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, token: null, client: null });
  const queryClient = useQueryClient();

  useEffect(() => {
    configureApi();
    (async () => {
      const token = await getStoredToken();
      setState({ loading: false, token, client: null });
    })();
  }, []);

  const signIn = useCallback(async (token: string, client: Client) => {
    await storeToken(token);
    setState({ loading: false, token, client });
  }, []);

  const signOut = useCallback(async () => {
    await storeToken(null);
    queryClient.clear();
    setState({ loading: false, token: null, client: null });
  }, [queryClient]);

  const setClient = useCallback((client: Client) => {
    setState((s) => ({ ...s, client }));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut, setClient }),
    [state, signIn, signOut, setClient]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
