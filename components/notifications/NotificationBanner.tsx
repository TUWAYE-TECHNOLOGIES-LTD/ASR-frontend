import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { fetchUserNotifications, markNotificationAsRead, AppNotification } from "../../services/notifications.service";

/**
 * Mobile Notification Toast Banner
 * Automatically checks for unread trial / subscription notifications on mount
 * and renders a floating banner at the top of the mobile screen.
 */
export function NotificationBanner() {
  const [activeNotification, setActiveNotification] = useState<AppNotification | null>(null);

  useEffect(() => {
    async function loadAlerts() {
      const items = await fetchUserNotifications();
      if (items.length > 0) {
        setActiveNotification(items[0]);
      }
    }
    loadAlerts();
  }, []);

  if (!activeNotification) return null;

  const handleDismiss = async () => {
    if (activeNotification) {
      await markNotificationAsRead(activeNotification.id);
      setActiveNotification(null);
    }
  };

  const getBgColor = () => {
    switch (activeNotification.type) {
      case "trial_expired":
      case "org_expired":
        return "#7f1d1d";
      case "trial_extended":
        return "#1e1b4b";
      default:
        return "#0f172a";
    }
  };

  const getBorderColor = () => {
    switch (activeNotification.type) {
      case "trial_expired":
      case "org_expired":
        return "#ef4444";
      case "trial_extended":
        return "#818cf8";
      default:
        return "#38bdf8";
    }
  };

  return (
    <View style={[styles.bannerContainer, { backgroundColor: getBgColor(), borderColor: getBorderColor() }]}>
      <View style={styles.contentRow}>
        <Text style={styles.iconEmoji}>
          {activeNotification.type.includes("expired") ? "🔔" : "🎉"}
        </Text>
        <View style={styles.textContainer}>
          <Text style={styles.titleText}>{activeNotification.title}</Text>
          <Text style={styles.messageText}>{activeNotification.message}</Text>
        </View>
        <TouchableOpacity style={styles.closeButton} onPress={handleDismiss}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconEmoji: {
    fontSize: 22,
  },
  textContainer: {
    flex: 1,
  },
  titleText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 2,
  },
  messageText: {
    fontSize: 13,
    color: "#e2e8f0",
    lineHeight: 18,
  },
  closeButton: {
    padding: 6,
  },
  closeText: {
    color: "#94a3b8",
    fontSize: 16,
    fontWeight: "700",
  },
});
