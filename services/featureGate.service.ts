// Tuwaye AI — Feature Entitlement & Feature Gate Service
import { useState, useEffect } from "react";
import { getSupabase } from "../lib/supabase";

export const DEFAULT_FREE_FEATURES = [
  "basic_recording",
  "luganda_asr",
];

export const DEFAULT_PRO_FEATURES = [
  "unlimited_recordings",
  "luganda_asr",
  "advanced_speech_scoring",
  "session_history",
  "guardian_access",
  "assigned_exercises",
];

export async function fetchUserFeatures(userId?: string): Promise<string[]> {
  const supabase = getSupabase();
  if (!supabase) return DEFAULT_FREE_FEATURES;

  try {
    if (!userId) {
      const { data: sessionData } = await supabase.auth.getSession();
      userId = sessionData?.session?.user?.id;
    }

    if (!userId) {
      return DEFAULT_FREE_FEATURES;
    }

    // Call RPC get_user_features
    const { data, error } = await supabase.rpc("get_user_features", {
      p_user_id: userId,
    });

    if (error || !data) {
      console.warn("RPC get_user_features unavailable, evaluating profile:", error?.message);
      
      // Fallback evaluation from profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id, is_admin, role")
        .eq("id", userId)
        .single();

      if (profile?.organization_id || profile?.is_admin || profile?.role === "org_admin") {
        return [...DEFAULT_PRO_FEATURES, "export_csv_impact_reports", "therapist_roster_management"];
      }

      return DEFAULT_PRO_FEATURES;
    }

    if (Array.isArray(data)) {
      return data;
    }

    return DEFAULT_FREE_FEATURES;
  } catch (err) {
    console.error("Error fetching user features:", err);
    return DEFAULT_FREE_FEATURES;
  }
}

/**
 * React Hook for feature gating in Expo components
 * @param featureKey The feature flag to evaluate (e.g. 'advanced_speech_scoring')
 */
export function useFeatureGate(featureKey: string) {
  const [hasFeature, setHasFeature] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [featuresList, setFeaturesList] = useState<string[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function checkFeature() {
      try {
        const supabase = getSupabase();
        let userId: string | undefined;
        if (supabase) {
          const { data: sessionData } = await supabase.auth.getSession();
          userId = sessionData?.session?.user?.id;
        }
        const userFeatures = await fetchUserFeatures(userId);

        if (isMounted) {
          setFeaturesList(userFeatures);
          setHasFeature(userFeatures.includes(featureKey));
        }
      } catch (err) {
        console.error("Feature gate error:", err);
        if (isMounted) setHasFeature(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkFeature();

    return () => {
      isMounted = false;
    };
  }, [featureKey]);

  return { hasFeature, loading, featuresList };
}
