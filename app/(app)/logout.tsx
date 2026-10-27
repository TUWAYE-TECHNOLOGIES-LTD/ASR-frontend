import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageDropdownModal } from "../../components/LanguageDropdownModal";
import { useLang } from "../../contexts/LanguageContext";
import { useAuth } from "../../hooks/useAuth";
import { usePaymentStore } from "../../store/payment.store";

export default function LogoutScreen() {
  const router = useRouter();
  const { setLang } = useLang();
  const { logout, isLoading } = useAuth();
  const revokePayment = usePaymentStore((s) => s.revoke);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      revokePayment(); // clear premium state on logout
      setLang("EN");
      router.replace("/(auth)/login" as any);
    } catch {
      revokePayment();
      router.replace("/(auth)/login" as any);
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header aligned on single line */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Sign Out</Text>
          <Text style={styles.headerSub}>Account Session</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <View style={styles.content}>
        {/* Sign Out Card */}
        <View style={styles.card}>
          <View style={styles.iconRing}>
            <MaterialCommunityIcons name="logout" size={36} color="#EF4444" />
          </View>

          <Text style={styles.cardTitle}>Are you sure you want to sign out?</Text>
          <Text style={styles.cardSub}>
            Your therapy progress, audio recordings, and custom phrases will stay securely saved on your account.
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => router.back()}
              disabled={isSigningOut || isLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.logoutBtn,
                (isSigningOut || isLoading) && styles.btnDisabled,
              ]}
              onPress={handleLogout}
              disabled={isSigningOut || isLoading}
              activeOpacity={0.85}
            >
              {isSigningOut || isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="logout" size={18} color="#FFFFFF" />
                  <Text style={styles.logoutBtnText}>Sign Out</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: { padding: 4 },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  card: {
    width: "100%",
    maxWidth: 640,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  iconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    borderWidth: 2,
    borderColor: "#FECACA",
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  cardSub: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 8,
  },

  actionRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
  },
  logoutBtn: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#EF4444",
  },
  logoutBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  btnDisabled: { opacity: 0.7 },
});
