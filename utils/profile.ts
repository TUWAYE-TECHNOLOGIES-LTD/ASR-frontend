import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSupabase } from "../lib/supabase";
import { useAuthStore } from "../store/auth.store";

const PROFILE_KEY = "user_profile";

export type UserProfile = {
  name: string;
  email: string;
  phone: string;
  address: string;
  guardianName: string;
  guardianPhone: string;
  guardianRelationship: string;
  profileImage: string;
  patientId: string;
};

const DEFAULT_PROFILE: UserProfile = {
  name: "",
  email: "",
  phone: "",
  address: "",
  guardianName: "",
  guardianPhone: "",
  guardianRelationship: "",
  profileImage: "",
  patientId: `MV-${Math.floor(10000 + Math.random() * 90000)}`,
};

export async function getProfile(): Promise<UserProfile> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
}

export async function saveProfile(
  profile: Partial<UserProfile>,
): Promise<void> {
  // Save to local AsyncStorage
  const current = await getProfile();
  const updated = { ...current, ...profile };
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));

  // Also sync to Supabase if user is logged in
  try {
    const supabase = getSupabase();
    const userId = useAuthStore.getState().user?.id;
    console.log("Profile sync — userId:", userId, "supabase configured:", !!supabase);
    if (supabase && userId) {
      const { error } = await supabase.from("users").upsert({
        id: userId,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        guardian_name: updated.guardianName,
        guardian_phone: updated.guardianPhone,
        guardian_relationship: updated.guardianRelationship,
      }, { onConflict: "id" });
      if (error) console.error("Supabase profile upsert error:", error);
      else console.log("Profile synced to Supabase successfully");
    } else {
      console.warn("Profile not synced — no userId or supabase not configured");
    }
  } catch (e) {
    console.warn("Profile sync to Supabase failed:", e);
  }
}
