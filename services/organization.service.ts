/**
 * Tuwaye AI — Organization Service (organization.service.ts)
 * Service logic for linking users to Enterprise & NGO packages via Organization Codes.
 */
import { getSupabase } from "../lib/supabase";
import { captureAccount } from './account-storage';
import { refreshAccess } from './subscription.service';

export interface OrganizationInfo {
  id: string;
  name: string;
  slug: string;
  orgCode: string;
  contactEmail: string | null;
  contactPhone: string | null;
  status: "active" | "suspended" | "expired";
  expiresAt: string | null;
}

export interface JoinOrgResult {
  success: boolean;
  message: string;
  orgName?: string;
  orgId?: string;
}

/**
 * Redeems an Organization Code (e.g. 'NGO-CARE-2026') for the current authenticated user.
 * Atomically links profile to organization, grants active subscription, and updates seat count.
 */
export async function joinOrganizationByCode(orgCode: string): Promise<JoinOrgResult> {
  try {
    const account = captureAccount();
    const supabase = getSupabase();
    if (!supabase) {
      return { success: false, message: "Supabase client not initialized." };
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    account.assertCurrent();
    if (userError || !userData?.user) {
      return { success: false, message: "User is not authenticated." };
    }

    const cleanCode = orgCode.trim().toUpperCase();
    if (!cleanCode) {
      return { success: false, message: "Organization code cannot be empty." };
    }

    const { data, error } = await supabase.rpc("join_organization_by_code", {
      p_user_id: userData.user.id,
      p_code: cleanCode,
    });
    account.assertCurrent();

    if (error) {
      console.error("Error joining organization:", error);
      return { success: false, message: error.message || "Failed to redeem organization code." };
    }

    const raw = data as Record<string, any>;
    if (raw?.success) {
      // Settings and the payment dialog share this path. Never set a local Pro
      // flag: fetch the authoritative entitlement after the atomic server join.
      await refreshAccess().catch(() => undefined);
      account.assertCurrent();
    }
    return {
      success: Boolean(raw?.success),
      message: raw?.message || "Processed organization code.",
      orgName: raw?.org_name || raw?.orgName,
      orgId: raw?.org_id || raw?.orgId,
    };
  } catch (err: any) {
    console.error("Exception in joinOrganizationByCode:", err);
    return { success: false, message: err.message || "An unexpected error occurred." };
  }
}

/**
 * Fetches current organization details for the logged-in user if linked to an organization.
 */
export async function getMyOrganizationDetails(): Promise<OrganizationInfo | null> {
  try {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) return null;

    // Get user profile organization_id
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", userData.user.id)
      .single();

    if (profileError || !profileData?.organization_id) {
      return null;
    }

    // Fetch organization info
    const { data: orgData, error: orgError } = await supabase
      .from("organizations")
      .select("id, name, slug, org_code, contact_email, contact_phone, status, expires_at")
      .eq("id", profileData.organization_id)
      .single();

    if (orgError || !orgData) return null;

    return {
      id: orgData.id,
      name: orgData.name,
      slug: orgData.slug,
      orgCode: orgData.org_code,
      contactEmail: orgData.contact_email,
      contactPhone: orgData.contact_phone,
      status: orgData.status as OrganizationInfo["status"],
      expiresAt: orgData.expires_at,
    };
  } catch (err) {
    console.error("Error getting my organization details:", err);
    return null;
  }
}
