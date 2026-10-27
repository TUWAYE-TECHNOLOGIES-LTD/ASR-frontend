import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getTherapistDashboardData, TherapistDashboardData } from "../../utils/therapist";
import { useAuth } from "../../hooks/useAuth";

export default function TherapistDashboard() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const [data, setData] = useState<TherapistDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTherapistDashboardData().then((res) => {
      setData(res);
      setLoading(false);
    });
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login" as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.headerTitle}>Dr. {user?.fullName || "Therapist"}</Text>
        </View>
        <TouchableOpacity style={styles.headerBtn} onPress={() => {
          router.push("/(therapist)/profile" as any)
        }}>
          <MaterialCommunityIcons name="account-circle-outline" size={32} color="#29B6F6" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color="#29B6F6" style={{ marginTop: 40 }} />
        ) : (
          <>

            {/* Patients List */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Patients ({data?.patients.length})</Text>
            </View>

            {data?.patients.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="account-group-outline" size={48} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Patients Yet</Text>
                <Text style={styles.emptySub}>Share your referral code with patients.</Text>
              </View>
            ) : (
              data?.patients.map((patient) => (
                <TouchableOpacity
                  key={patient.id}
                  style={styles.patientCard}
                  onPress={() => router.push(`/(therapist)/patient/${patient.id}` as any)}
                  activeOpacity={0.7}
                >
                  <View style={styles.patientAvatar}>
                    <Text style={styles.avatarText}>{patient.full_name?.charAt(0).toUpperCase() || "?"}</Text>
                  </View>
                  <View style={styles.patientInfo}>
                    <Text style={styles.patientName}>{patient.full_name}</Text>
                    <Text style={styles.patientPhone}>{patient.phone || "No phone number"}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={24} color="#94A3B8" />
                </TouchableOpacity>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  greeting: { fontSize: 14, color: "#64748B", marginBottom: 4 },
  headerTitle: { fontSize: 24, fontWeight: "800", color: "#1E293B" },
  headerBtn: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40, width: '100%', maxWidth: 900, alignSelf: 'center' },
  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#334155" },
  patientCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  patientAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E0F2FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarText: { color: "#0284C7", fontSize: 20, fontWeight: "700" },
  patientInfo: { flex: 1 },
  patientName: { fontSize: 16, fontWeight: "700", color: "#1E293B", marginBottom: 4 },
  patientPhone: { fontSize: 13, color: "#64748B" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
    backgroundColor: "white",
    borderRadius: 20,
    marginTop: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#475569", marginTop: 16, marginBottom: 8 },
  emptySub: { fontSize: 14, color: "#94A3B8" },
});
