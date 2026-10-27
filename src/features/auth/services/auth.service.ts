import { emailRedirect } from "./email-auth.service";
import {
  IS_SUPABASE_CONFIGURED,
} from "../../../../constants/config";
import { getSupabase } from "../../../../lib/supabase";
import type { AuthUser, SignUpPayload } from "../../../../types/auth.types";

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
    throw new AuthServiceError(
      "Account services are unavailable. Please contact support.",
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error) {
    const msg = error.message?.includes("Network request failed")
      ? "Cannot connect. Check your internet connection and retry."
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
    throw new AuthServiceError(
      "Account services are unavailable. Please contact support.",
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: payload.password,
    options: {
      emailRedirectTo: emailRedirect(),
      data: {
        full_name: payload.fullName.trim(),
        phone: payload.phone ?? "",
        guardian_name: payload.guardianName ?? "",
        guardian_phone: payload.guardianPhone ?? "",
        guardian_relationship: payload.guardianRelationship ?? "",
        role: payload.role ?? "patient",
        therapist_code: payload.therapistCode ?? "",
        momo_name: payload.momoName ?? "",
      },
    },
  });

  if (error) {
    const msg = error.message?.includes("Network request failed")
      ? "Cannot connect. Check your internet connection and retry."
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

  const needsEmailConfirmation = !data.session;

  return { user, needsEmailConfirmation };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      const msg = error.message?.includes("Network request failed")
        ? "Cannot connect. Check your internet connection and retry."
        : error.message;
      throw new AuthServiceError(msg);
    }
  }
}

export function isAuthConfigured(): boolean {
  return IS_SUPABASE_CONFIGURED;
}
