import AsyncStorage from "@react-native-async-storage/async-storage";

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
  const current = await getProfile();
  await AsyncStorage.setItem(
    PROFILE_KEY,
    JSON.stringify({ ...current, ...profile }),
  );
}
