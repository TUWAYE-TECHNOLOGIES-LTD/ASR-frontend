import * as Linking from "expo-linking";
import {
  DEV_AUTH_BYPASS,
  IS_SUPABASE_CONFIGURED,
} from "../constants/config";
import { getSupabase } from "../lib/supabase";
import type { AuthUser, SignUpPayload } from "../types/auth.types";
import { saveProfile } from "../utils/profile";

/** Deep link for email links when confirmation is re-enabled later */
function getEmailRedirectTo(): string {
  const fromEnv = process.env.EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT?.trim();
  if (fromEnv) return fromEnv;
  return Linking.createURL("auth/callback");
}

export type SignUpResult = {
  user: AuthUser;
  /** True when Supabase still requires email confirmation (no session yet) */
  needsEmailConfirmation: boolean;
};

function mapUser(
  id: string,
  email: string,
  metadata?: Record<string, unknown>,
): AuthUser {
  return {
    id,
    email,
    fullName:
      typeof metadata?.full_name === "string" ? metadata.full_name : undefined,
    phone: typeof metadata?.phone === "string" ? metadata.phone : undefined,
  };
}

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthServiceError";
  }
}

export async function signIn(
  email: string,
  password: string,
): Promise<AuthUser> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !password) {
    throw new AuthServiceError("Email and password are required.");
  }

  const supabase = getSupabase();
  if (!supabase) {
    if (DEV_AUTH_BYPASS) {
      const devUser: AuthUser = {
        id: "dev-local-user",
        email: trimmedEmail,
        fullName: "Dev User",
      };
      await saveProfile({ email: trimmedEmail, name: devUser.fullName ?? "" });
      return devUser;
    }
    throw new AuthServiceError(
      "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env",
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error) {
    const msg = error.message?.includes("Network request failed")
      ? "Cannot reach Supabase. Check EXPO_PUBLIC_SUPABASE_URL in .env matches your project (Settings → API), then restart with: npx expo start -c"
      : error.message;
    throw new AuthServiceError(msg);
  }
  if (!data.user?.email) throw new AuthServiceError("Sign in failed.");

  return mapUser(
    data.user.id,
    data.user.email,
    data.user.user_metadata as Record<string, unknown>,
  );
}

export async function signUp(payload: SignUpPayload): Promise<SignUpResult> {
  const email = payload.email.trim().toLowerCase();
  if (!email || !payload.password || !payload.fullName.trim()) {
    throw new AuthServiceError("Name, email, and password are required.");
  }

  const supabase = getSupabase();
  if (!supabase) {
    if (DEV_AUTH_BYPASS) {
      await saveProfile({
        name: payload.fullName.trim(),
        email,
        phone: payload.phone ?? "",
        guardianName: payload.guardianName ?? "",
        guardianPhone: payload.guardianPhone ?? "",
        guardianRelationship: payload.guardianRelationship ?? "",
        therapistCode: payload.therapistCode ?? "",
        role: payload.role ?? "patient",
        momoName: payload.momoName ?? "",
      });
      return {
        user: { id: "dev-local-user", email, fullName: payload.fullName.trim() },
        needsEmailConfirmation: false,
      };
    }
    throw new AuthServiceError(
      "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env",
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: payload.password,
    options: {
      emailRedirectTo: getEmailRedirectTo(),
      data: {
        full_name: payload.fullName.trim(),
        phone: payload.phone ?? "",
        guardian_name: payload.guardianName ?? "",
        guardian_phone: payload.guardianPhone ?? "",
        guardian_relationship: payload.guardianRelationship ?? "",
        role: payload.role ?? "patient",
        therapist_code: null,
        momo_name: payload.momoName ?? "",
      },
    },
  });

  if (error) {
    const msg = error.message?.includes("Network request failed")
      ? "Cannot reach Supabase. Check EXPO_PUBLIC_SUPABASE_URL in .env matches your project (Settings → API), then restart with: npx expo start -c"
      : error.message;
    throw new AuthServiceError(msg);
  }
  if (!data.user?.email) {
    throw new AuthServiceError("Sign up failed. Please try again.");
  }

  const user = mapUser(
    data.user.id,
    data.user.email,
    data.user.user_metadata as Record<string, unknown>,
  );

  await saveProfile(
    {
      name: payload.fullName.trim(),
      email,
      phone: payload.phone ?? "",
      guardianName: payload.guardianName ?? "",
      guardianPhone: payload.guardianPhone ?? "",
      guardianRelationship: payload.guardianRelationship ?? "",
      therapistCode: payload.therapistCode ?? "",
      role: payload.role ?? "patient",
      momoName: payload.momoName ?? "",
    },
    { userId: user.id },
  );

  const needsEmailConfirmation = !data.session;

  if (needsEmailConfirmation) {
    throw new AuthServiceError(
      "Account created, but email confirmation is still required. " +
        "In Supabase: Authentication → Providers → Email → turn OFF \"Confirm email\". " +
        "Also set Site URL away from localhost (Authentication → URL Configuration). " +
        "Then sign in with your password.",
    );
  }

  return { user, needsEmailConfirmation: false };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) {
      const msg = error.message?.includes("Network request failed")
        ? "Cannot reach Supabase. Check EXPO_PUBLIC_SUPABASE_URL in .env matches your project (Settings → API), then restart with: npx expo start -c"
        : error.message;
      throw new AuthServiceError(msg);
    }
  }
}

export async function restoreSession(): Promise<AuthUser | null> {
  const supabase = getSupabase();
  if (!supabase) {
    if (DEV_AUTH_BYPASS) return null;
    return null;
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user?.email) return null;

  return mapUser(
    data.session.user.id,
    data.session.user.email,
    data.session.user.user_metadata as Record<string, unknown>,
  );
}

export function isAuthConfigured(): boolean {
  return IS_SUPABASE_CONFIGURED || DEV_AUTH_BYPASS;
}
