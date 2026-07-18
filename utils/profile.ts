import AsyncStorage from "@react-native-async-storage/async-storage";
import { AvatarType } from "../components/therapy/SpeakingAvatar";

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
  age: string;       // stored as string from TextInput
  gender: "male" | "female" | "";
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
  age: "",
  gender: "",
};

export async function getProfile(): Promise<UserProfile> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
}

export async function saveProfile(
  profile: Partial<UserProfile>,
): Promise<void> {
  const current = await getProfile();
  await AsyncStorage.setItem(
    PROFILE_KEY,
    JSON.stringify({ ...current, ...profile }),
  );
}

/**
 * Derives which avatar to show based on the user's age and gender.
 *
 * Rules:
 *  - Age < 15             → kid
 *  - Age ≥ 15, female     → lady
 *  - Age ≥ 15, male / unknown → man
 */
export function getAvatarType(profile: UserProfile): AvatarType {
  const age = parseInt(profile.age, 10);
  if (!isNaN(age) && age < 15) return "kid";
  if (profile.gender === "female") return "lady";
  return "man";
}
