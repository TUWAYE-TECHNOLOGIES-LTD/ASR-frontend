import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { Alert } from "react-native";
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
  therapistCode?: string; // used during signup
  role?: string;
  momoName?: string; // Mobile money registered name for payouts

  userId: string;
  age: string;
  gender: "male" | "female" | "";
};

export type SaveProfileOptions = {
  /** Pass when auth store may not have userId yet (e.g. during signup). */
  userId?: string;
};

export type SaveProfileResult = {
  localSaved: boolean;
  remoteSynced: boolean;
  remoteError?: string;
  authMetadataWarning?: string;
};

const DEFAULT_PROFILE: UserProfile = {
  name: "",
  email: "",
  phone: "",
  address: "",
  guardianName: "",
  guardianPhone: "",
  guardianRelationship: "",
  role: "patient",
  momoName: "",

  userId: `MV-${Math.floor(10000 + Math.random() * 90000)}`,
  age: "",
  gender: "",
};

const PROFILE_COLUMNS =
  "full_name, phone, address, guardian_name, guardian_phone, guardian_relationship, avatar_url, assigned_therapist_id, therapist_code, role, momo_name";

function mapRowToProfile(data: Record<string, unknown>): Partial<UserProfile> {
  return {
    name: (data.full_name as string) ?? "",
    phone: (data.phone as string) ?? "",
    address: (data.address as string) ?? "",
    guardianName: (data.guardian_name as string) ?? "",
    guardianPhone: (data.guardian_phone as string) ?? "",
    guardianRelationship: (data.guardian_relationship as string) ?? "",
    role: (data.role as string) ?? "patient",
    momoName: (data.momo_name as string) ?? "",
    therapistCode: (data.therapist_code as string) ?? "",
  };
}

async function readLocalProfile(): Promise<UserProfile> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (!raw) return { ...DEFAULT_PROFILE };

  const parsed = JSON.parse(raw);
  if (parsed.patientId && !parsed.userId) {
    parsed.userId = parsed.patientId;
    delete parsed.patientId;
  }
  return { ...DEFAULT_PROFILE, ...parsed };
}

/**
 * Resolve the authenticated Supabase user id from the live session (not Zustand cache).
 */
async function resolveAuthenticatedUserId(
  options?: SaveProfileOptions,
): Promise<{ userId?: string; error?: string }> {
  if (options?.userId) return { userId: options.userId };

  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError) return { error: sessionError.message };

  if (sessionData.session?.user?.id) {
    return { userId: sessionData.session.user.id };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { error: userError.message };
  if (userData.user?.id) return { userId: userData.user.id };

  return { error: "You must be signed in to sync profile changes." };
}

/**
 * Fetch the user's profile row from the Supabase `profiles` table.
 */
async function fetchProfileFromSupabase(
  userId?: string,
): Promise<Partial<UserProfile> | null> {
  try {
    const supabase = getSupabase();
    const id = userId ?? (await resolveAuthenticatedUserId()).userId;
    if (!supabase || !id) return null;

    let data: Record<string, unknown> | null = null;
    let error: { message: string } | null = null;

    const fullRes = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    data = fullRes.data as Record<string, unknown> | null;
    error = fullRes.error;

    if (error?.message.includes("column")) {
      const fallbackRes = await supabase
        .from("profiles")
        .select(
          "full_name, phone, guardian_name, guardian_phone, guardian_relationship",
        )
        .eq("id", id)
        .maybeSingle();
      data = fallbackRes.data as Record<string, unknown> | null;
      error = fallbackRes.error;
    }

    if (error || !data) return null;
    return mapRowToProfile(data);
  } catch (e) {
    console.error("[Profile] fetchFromSupabase exception:", e);
    return null;
  }
}

export async function getProfile(): Promise<UserProfile> {
  let local = await readLocalProfile();
  const authState = useAuthStore.getState();

  if (authState.user?.email) {
    local.email = authState.user.email;
  }

  if (!local.name && authState.isAuthenticated) {
    const remote = await fetchProfileFromSupabase();
    if (remote?.name) {
      const merged = { ...local, ...remote };
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(merged));
      return merged;
    }

    const user = authState.user;
    if (user) {
      const fallback: Partial<UserProfile> = {};
      if (user.email) fallback.email = user.email;
      if (user.fullName) fallback.name = user.fullName;
      if (user.phone) fallback.phone = user.phone;
      if (Object.keys(fallback).length > 0) {
        const merged = { ...local, ...fallback };
        await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  }

  return local;
}

/** Pull latest profile from Supabase after login (remote wins for profile fields). */
export async function refreshProfileFromServer(): Promise<UserProfile> {
  const authState = useAuthStore.getState();
  const local = await readLocalProfile();
  const remote = await fetchProfileFromSupabase();

  const merged: UserProfile = {
    ...local,
    ...(remote ?? {}),
    email: authState.user?.email ?? local.email,
  };

  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(merged));
  return merged;
}

export async function clearProfileCache(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_KEY);
}

async function buildProfileRowPayload(updated: UserProfile): Promise<Record<string, any>> {
  const payload: Record<string, any> = {
    full_name: updated.name,
    phone: updated.phone ?? "",
    guardian_name: updated.guardianName ?? "",
    guardian_phone: updated.guardianPhone ?? "",
    guardian_relationship: updated.guardianRelationship ?? "",
    role: updated.role ?? "patient",
  };

  if (updated.role === "therapist" && updated.therapistCode) {
    payload.therapist_code = updated.therapistCode;
  }
  
  if (updated.momoName) {
    payload.momo_name = updated.momoName;
  }

  if (updated.address) {
    payload.address = updated.address;
  }
  
  if (updated.therapistCode) {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase.from('profiles').select('id').eq('therapist_code', updated.therapistCode.trim()).single();
      if (data?.id) {
        payload.assigned_therapist_id = data.id;
      }
    }
  }

  return payload;
}

async function persistProfileRow(
  userId: string,
  updated: UserProfile,
): Promise<{ error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };

  const payload = await buildProfileRowPayload(updated);
  const optionalColumns = ["avatar_url", "address", "assigned_therapist_id"] as const;

  for (let attempt = 0; attempt <= optionalColumns.length; attempt++) {
    const { data: existing, error: readError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (readError) {
      if (
        readError.message.includes("column") &&
        attempt < optionalColumns.length
      ) {
        for (let i = optionalColumns.length - 1; i >= attempt; i--) {
          delete payload[optionalColumns[i]];
        }
        continue;
      }
      return { error: readError.message };
    }

    if (existing) {
      const { data, error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", userId)
        .select("id");

      if (error) {
        if (error.message.includes("column") && attempt < optionalColumns.length) {
          for (let i = optionalColumns.length - 1; i >= attempt; i--) {
            delete payload[optionalColumns[i]];
          }
          continue;
        }
        return { error: error.message };
      }

      if (data && data.length > 0) {
        return {};
      }

      return {
        error:
          "Could not update profile — session may be invalid. Sign out and sign in again.",
      };
    }

    const insertRow: Record<string, string> = {
      id: userId,
      ...payload,
    };

    const { error: insertError } = await supabase
      .from("profiles")
      .insert(insertRow);

    if (!insertError) return {};

    if (
      insertError.message.includes("column") &&
      attempt < optionalColumns.length
    ) {
      for (let i = optionalColumns.length - 1; i >= attempt; i--) {
        delete payload[optionalColumns[i]];
        delete insertRow[optionalColumns[i]];
      }
      continue;
    }

    return { error: insertError.message };
  }

  return { error: "Profile sync failed after retries." };
}

async function syncAuthMetadata(
  updated: UserProfile,
  previous: UserProfile,
): Promise<{ warning?: string }> {
  const supabase = getSupabase();
  if (!supabase) return {};

  const nameChanged = updated.name !== previous.name;
  const phoneChanged = updated.phone !== previous.phone;
  if (!nameChanged && !phoneChanged) return {};

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: updated.name,
      phone: updated.phone,
    },
  });

  if (error) {
    console.warn("[Profile] Auth metadata sync warning:", error.message);
    return { warning: error.message };
  }

  const authUser = useAuthStore.getState().user;
  if (authUser) {
    useAuthStore.getState().setUser({
      ...authUser,
      fullName: updated.name,
      phone: updated.phone,
    });
  }

  return {};
}

export async function saveProfile(
  profile: Partial<UserProfile>,
  options?: SaveProfileOptions,
): Promise<SaveProfileResult> {
  const current = await readLocalProfile();
  const authState = useAuthStore.getState();
  if (authState.user?.email && !profile.email) {
    current.email = authState.user.email;
  }

  const { userId, error: authError } = await resolveAuthenticatedUserId(options);

  const updated: UserProfile = { ...current, ...profile };

  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));

  const supabase = getSupabase();
  if (!supabase || !userId) {
    const reason = authError ?? "You must be signed in to sync profile changes.";
    console.warn("[Profile] Remote sync skipped:", reason);
    return { localSaved: true, remoteSynced: false, remoteError: reason };
  }

  try {
    const profileResult = await persistProfileRow(userId, updated);
    if (profileResult.error) {
      console.error("[Profile] Supabase persist error:", profileResult.error);
      return {
        localSaved: true,
        remoteSynced: false,
        remoteError: profileResult.error,
      };
    }

    const authResult = await syncAuthMetadata(updated, current);

    return {
      localSaved: true,
      remoteSynced: true,
      authMetadataWarning: authResult.warning,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Profile sync failed.";
    console.warn("[Profile] Sync to Supabase failed:", e);
    return { localSaved: true, remoteSynced: false, remoteError: message };
  }
}

/** Show an alert after save — surfaces sync failures clearly. */
export function alertSaveResult(
  result: SaveProfileResult,
  successTitle = "Saved",
): void {
  if (!result.remoteSynced) {
    Alert.alert(
      "Sync failed",
      result.remoteError
        ? `Could not save to the server: ${result.remoteError}`
        : "Could not save to the server. Check your connection and try again.",
    );
    return;
  }

  if (result.authMetadataWarning) {
    Alert.alert(
      successTitle,
      "Profile saved to the database. Auth metadata could not be updated — check the profiles table, not Authentication → Users.",
    );
    return;
  }

  Alert.alert(successTitle, "Your changes have been saved to the server.");
}


