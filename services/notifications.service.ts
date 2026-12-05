// Tuwaye AI — Notifications Service (notifications.service.ts)
import { getSupabase } from "../lib/supabase";

export interface AppNotification {
  id: string;
  userId: string | null;
  organizationId: string | null;
  type:
    | "trial_started"
    | "trial_expiring_soon"
    | "trial_expired"
    | "trial_extended"
    | "org_expired"
    | "therapist_task"
    | "milestone_unlocked"
    | "system"
    | string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export async function fetchUserNotifications(): Promise<AppNotification[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData?.session?.user?.id;
    if (!userId) return [];

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .or(`user_id.eq.${userId}`)
      .eq("is_read", false)
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((item) => ({
      id: item.id,
      userId: item.user_id,
      organizationId: item.organization_id,
      type: item.type,
      title: item.title,
      message: item.message,
      isRead: item.is_read,
      createdAt: item.created_at,
    }));
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return [];
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    return !error;
  } catch (err) {
    console.error("Error marking notification read:", err);
    return false;
  }
}
