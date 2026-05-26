import { useRouter, useSegments } from "expo-router";
import React, { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { restoreSession } from "../../services/auth.service";
import { recordingsRepository } from "../../services/recordings.repository";
import { useAuthStore } from "../../store/auth.store";
import { getSupabase } from "../../lib/supabase";
import { IS_SUPABASE_CONFIGURED } from "../../constants/config";

/**
 * Root auth bootstrap: restore Supabase session, sync pending recordings,
 * and keep persisted login state in sync with the server.
 */
export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (!isHydrated || bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    (async () => {
      if (!IS_SUPABASE_CONFIGURED) return;

      try {
        const user = await restoreSession();
        if (user) {
          setUser(user);
          await recordingsRepository.syncPending().catch(() => {});
        } else if (isAuthenticated) {
          logout();
        }
      } catch {
        if (isAuthenticated) logout();
      }
    })();
  }, [isHydrated, isAuthenticated, logout, setUser]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        setUser({
          id: session.user.id,
          email: session.user.email,
          fullName:
            typeof session.user.user_metadata?.full_name === "string"
              ? session.user.user_metadata.full_name
              : undefined,
        });
      } else {
        logout();
      }
    });

    return () => data.subscription.unsubscribe();
  }, [logout, setUser]);

  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === "(auth)";
    const onLoginOrSignup =
      segments[1] === "login" || segments[1] === "signup";

    if (isAuthenticated && inAuthGroup && onLoginOrSignup) {
      router.replace("/(app)/home" as any);
    }
  }, [isAuthenticated, isHydrated, router, segments]);

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#29B6F6" />
      </View>
    );
  }

  return <>{children}</>;
}
