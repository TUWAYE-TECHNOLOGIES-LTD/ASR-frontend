import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AppNotification,
  fetchUserNotifications,
  markNotificationAsRead,
} from "../../services/notifications.service";
import { getSupabase } from "../../lib/supabase";

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [selectedNotifForModal, setSelectedNotifForModal] = useState<AppNotification | null>(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    setLoading(true);
    try {
      const supabase = getSupabase();
      if (!supabase) return;

      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        setNotifications([]);
        return;
      }

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .or(`user_id.eq.${userId},user_id.is.null`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formatted: AppNotification[] = (data || []).map((item) => ({
        id: item.id,
        userId: item.user_id,
        organizationId: item.organization_id,
        type: item.type,
        title: item.title,
        message: item.message,
        isRead: item.is_read,
        createdAt: item.created_at,
      }));

      setNotifications(formatted);
    } catch (err) {
      console.error("Error fetching notifications list:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const handleMarkAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
    if (unreadIds.length === 0) return;

    try {
      const supabase = getSupabase();
      if (supabase) {
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .in("id", unreadIds);
      }
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  };

  const handleNotificationPress = async (item: AppNotification) => {
    if (!item.isRead) {
      await markNotificationAsRead(item.id);
      setNotifications(
        notifications.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
    }

    // Smart routing & detail modal logic:
    if (item.type === "system" || item.type === "milestone_unlocked") {
      // System broadcast or announcement -> Open detail view modal to read full broadcast
      setSelectedNotifForModal(item);
    } else if (item.type.includes("trial") || item.type.includes("expired")) {
      // Subscription / Trial / Org status -> Subscription settings
      router.push("/(app)/settings" as any);
    } else if (item.type === "therapist_task") {
      // Therapist assigned task -> Therapy dashboard
      router.push("/(app)/therapy" as any);
    } else {
      // Default detail modal
      setSelectedNotifForModal(item);
    }
  };

  const filtered = notifications.filter((n) =>
    activeFilter === "UNREAD" ? !n.isRead : true
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const getIcon = (type: string) => {
    switch (type) {
      case "trial_started":
        return { name: "sparkles", color: "#00A8E8", bg: "#F0F9FF" };
      case "trial_expiring_soon":
        return { name: "clock-alert-outline", color: "#F59E0B", bg: "#FFFBEB" };
      case "trial_expired":
      case "org_expired":
        return { name: "alert-circle-outline", color: "#EF4444", bg: "#FEF2F2" };
      case "trial_extended":
        return { name: "gift-outline", color: "#8B5CF6", bg: "#F5F3FF" };
      default:
        return { name: "bell-outline", color: "#3DC896", bg: "#ECFDF5" };
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>

        {unreadCount > 0 ? (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markReadBtn}>
            <Text style={styles.markReadText}>Mark Read</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 60 }} />
        )}
      </View>

      {/* Filter Chips */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, activeFilter === "ALL" && styles.filterChipActive]}
          onPress={() => setActiveFilter("ALL")}
        >
          <Text style={[styles.filterChipText, activeFilter === "ALL" && styles.filterChipTextActive]}>
            All ({notifications.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === "UNREAD" && styles.filterChipActive]}
          onPress={() => setActiveFilter("UNREAD")}
        >
          <Text style={[styles.filterChipText, activeFilter === "UNREAD" && styles.filterChipTextActive]}>
            Unread ({unreadCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Notification Content List */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#00A8E8" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centerBox}>
          <MaterialCommunityIcons name="bell-off-outline" size={48} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptySub}>
            {activeFilter === "UNREAD"
              ? "You have read all your notifications!"
              : "Updates and alerts from your therapist and app will appear here."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadNotifications} colors={["#00A8E8"]} />
          }
          renderItem={({ item }) => {
            const iconObj = getIcon(item.type);
            return (
              <TouchableOpacity
                style={[styles.card, !item.isRead && styles.cardUnread]}
                onPress={() => handleNotificationPress(item)}
                activeOpacity={0.8}
              >
                <View style={[styles.iconBox, { backgroundColor: iconObj.bg }]}>
                  <MaterialCommunityIcons name={iconObj.name as any} size={24} color={iconObj.color} />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.cardTitle, !item.isRead && styles.cardTitleUnread]}>
                      {item.title}
                    </Text>
                    {!item.isRead && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.cardMessage}>{item.message}</Text>
                  <Text style={styles.cardTime}>
                    {new Date(item.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Broadcast Announcement Detail Modal */}
      <Modal
        visible={!!selectedNotifForModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedNotifForModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedNotifForModal(null)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialCommunityIcons name="bullhorn-outline" size={22} color="#00A8E8" />
                <Text style={styles.modalHeaderTitle}>Announcement</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedNotifForModal(null)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalNotifTitle}>{selectedNotifForModal?.title}</Text>
            <Text style={styles.modalNotifTime}>
              {selectedNotifForModal &&
                new Date(selectedNotifForModal.createdAt).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
            </Text>

            <ScrollView style={{ maxHeight: 250, marginVertical: 12 }}>
              <Text style={styles.modalNotifMessage}>{selectedNotifForModal?.message}</Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setSelectedNotifForModal(null)}
            >
              <Text style={styles.modalBtnText}>Got It</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#1E293B" },
  markReadBtn: { backgroundColor: "#F0F9FF", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  markReadText: { fontSize: 12, fontWeight: "700", color: "#00A8E8" },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
  },
  filterChipActive: {
    backgroundColor: "#00A8E8",
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  listContent: { padding: 16, gap: 12, width: '100%', maxWidth: 800, alignSelf: 'center' },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center", padding: 30 },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#1E293B", marginTop: 12 },
  emptySub: { fontSize: 13, color: "#64748B", textAlign: "center", marginTop: 6, lineHeight: 18 },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
  },
  cardUnread: {
    borderColor: "#BAE6FD",
    backgroundColor: "#F0F9FF",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: "#1E293B" },
  cardTitleUnread: { color: "#0F172A", fontWeight: "800" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#00A8E8" },
  cardMessage: { fontSize: 13, color: "#475569", marginTop: 4, lineHeight: 18 },
  cardTime: { fontSize: 11, color: "#94A3B8", marginTop: 8 },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
  },
  modalHeaderTitle: { fontSize: 16, fontWeight: "800", color: "#00A8E8" },
  modalNotifTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  modalNotifTime: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  modalNotifMessage: { fontSize: 14, color: "#334155", lineHeight: 22 },
  modalBtn: {
    backgroundColor: "#00A8E8",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  modalBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
