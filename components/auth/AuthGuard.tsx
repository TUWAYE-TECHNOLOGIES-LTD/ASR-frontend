import { Redirect, useSegments } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { restoreSession } from "../../services/auth.service";
import { useAuthStore } from "../../store/auth.store";

type Props = {
  children: React.ReactNode;
};

/**
 * Protects (app) routes — redirects unauthenticated users to login.
 * Restores Supabase session on mount when configured.
 */
export function AuthGuard({ children }: Props) {
  const segments = useSegments();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    if (!isHydrated || isAuthenticated) return;
    restoreSession()
      .then((user) => {
        if (user) setUser(user);
      })
      .catch(() => {});
  }, [isHydrated, isAuthenticated, setUser]);

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#29B6F6" />
      </View>
    );
  }

  const inAppGroup = segments[0] === "(app)";
  if (inAppGroup && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <>{children}</>;
}
