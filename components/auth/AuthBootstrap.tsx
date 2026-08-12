import { useRouter, useSegments } from "expo-router";
import React, { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { IS_SUPABASE_CONFIGURED } from "../../constants/config";
import { getSupabase } from "../../lib/supabase";
import { restoreSession } from "../../services/auth.service";
import { recordingsRepository } from "../../services/recordings.repository";
import {
  fetchActiveSubscription,
  subscriptionToPremiumDetails,
} from "../../services/subscription.service";
import { useAuthStore } from "../../store/auth.store";
import { usePaymentStore } from "../../store/payment.store";
import { useFreemium } from "../../hooks/useFreemium";
import { clearProfileCache, refreshProfileFromServer } from "../../utils/profile";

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
  const unlockPremium = usePaymentStore((s) => s.unlock);
  const revokePremium = usePaymentStore((s) => s.revoke);
  const { initTrial } = useFreemium();
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (!isHydrated || bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    (async () => {
      if (!IS_SUPABASE_CONFIGURED) return;

      // Start 7-day trial clock on first launch
      await initTrial();

      try {
        const user = await restoreSession();
        if (user) {
          setUser(user);
          await refreshProfileFromServer().catch(() => {});
          await recordingsRepository.syncPending().catch(() => { });

          // Sync subscription status from Supabase (survives reinstalls)
          try {
            const sub = await fetchActiveSubscription();
            if (sub) {
              unlockPremium(subscriptionToPremiumDetails(sub));
            } else {
              revokePremium();
            }
          } catch {
            // Network unavailable — keep local cache as fallback
          }
        } else if (isAuthenticated) {
          await clearProfileCache().catch(() => {});
          logout();
        }
      } catch {
        if (isAuthenticated) {
          await clearProfileCache().catch(() => {});
          logout();
        }
      }
    })();
  }, [isHydrated, isAuthenticated, logout, setUser, unlockPremium, revokePremium]);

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
        clearProfileCache().catch(() => {});
        logout();
      }
    });

    return () => data.subscription.unsubscribe();
  }, [logout, setUser]);

  useEffect(() => {
    if (!isHydrated) return;

    const inOnboarding = segments[0] === "(onboarding)";
    const inAuthGroup = segments[0] === "(auth)";
    const onLoginOrSignup =
      segments[1] === "login" || segments[1] === "signup";

    // Never redirect away from onboarding — let it complete naturally
    if (inOnboarding) return;

    if (isAuthenticated && inAuthGroup && onLoginOrSignup) {
      import("../../utils/profile").then(({ getProfile }) => {
        getProfile().then((profile) => {
          if (profile.role === "therapist") {
            router.replace("/(therapist)/dashboard" as any);
          } else {
            router.replace("/(app)/home" as any);
          }
        }).catch(() => {
          router.replace("/(app)/home" as any);
        });
      });
    }
  }, [isAuthenticated, isHydrated, router, segments]);

  if (!isHydrated) {
    // Don't block index or onboarding with a spinner — let them render
    const inOnboarding = segments[0] === "(onboarding)";
    const isIndex = (segments as string[]).length === 0 || (segments[0] as string) === "index";
    if (inOnboarding || isIndex) return <>{children}</>;

    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#29B6F6" />
      </View>
    );
  }

  return <>{children}</>;
}
