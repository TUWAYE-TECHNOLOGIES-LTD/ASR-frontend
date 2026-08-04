import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useFeatureGate } from "../../services/featureGate.service";

interface FeatureGateGuardProps {
  featureKey: string;
  featureTitle?: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Reusable Mobile Feature Gate Component
 * Evaluates feature entitlements for freemium / pro / organization users.
 * If feature is OFF, displays an interactive paywall upgrade sheet.
 */
export function FeatureGateGuard({
  featureKey,
  featureTitle = "Pro Feature",
  description = "This feature requires an active Pro subscription or a sponsored Organization package code.",
  children,
}: FeatureGateGuardProps) {
  const router = useRouter();
  const { hasFeature, loading } = useFeatureGate(featureKey);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  // Feature is enabled — render children content
  if (hasFeature) {
    return <>{children}</>;
  }

  // Feature is OFF — render Paywall Upgrade Card
  return (
    <View style={styles.paywallCard}>
      <View style={styles.iconCircle}>
        <Text style={styles.lockEmoji}>🔒</Text>
      </View>

      <Text style={styles.paywallTitle}>{featureTitle} Locked</Text>
      <Text style={styles.paywallDescription}>{description}</Text>

      <View style={styles.buttonGroup}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push("/(app)/subscription")}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>💳 Upgrade to Pro</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push("/(app)/settings")}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>🏢 Enter Organization Code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  paywallCard: {
    margin: 16,
    padding: 24,
    borderRadius: 20,
    backgroundColor: "#1e1e2d",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(2, 132, 199, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  lockEmoji: {
    fontSize: 28,
  },
  paywallTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
    textAlign: "center",
  },
  paywallDescription: {
    fontSize: 14,
    color: "#a1a1aa",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonGroup: {
    width: "100%",
    gap: 12,
  },
  primaryButton: {
    backgroundColor: "#0284c7",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    width: "100%",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    width: "100%",
  },
  secondaryButtonText: {
    color: "#e4e4e7",
    fontSize: 14,
    fontWeight: "600",
  },
});
