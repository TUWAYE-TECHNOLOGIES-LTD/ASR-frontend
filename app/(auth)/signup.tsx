import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignupScreen() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={32}
            color="#29B6F6"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Account</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heroTitle}>Join Tuwaye AI</Text>
          <Text style={styles.heroSub}>
            Setting up your communication profile is the first step to clarity.
          </Text>

          {/* Section: Personal Details */}
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="account-outline"
              size={20}
              color="#29B6F6"
            />
            <Text style={styles.sectionLabel}>PERSONAL DETAILS</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="account-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="e.g. John Doe"
                style={styles.input}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="email-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="john@example.com"
                style={styles.input}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contact Number</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="phone-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="+1 (555) 000-0000"
                style={styles.input}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Section: Guardian Information */}
          <View style={styles.guardianCard}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons
                name="heart-outline"
                size={20}
                color="#64748B"
              />
              <Text style={[styles.sectionLabel, { color: "#64748B" }]}>
                GUARDIAN INFORMATION
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Guardian Name</Text>
              <TextInput
                placeholder="Full name of guardian"
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Guardian Contact</Text>
              <TextInput
                placeholder="Guardian's phone number"
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Relationship</Text>
              <TextInput
                placeholder="e.g. Spouse, Parent, Caregiver"
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Section: Security */}
          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <MaterialCommunityIcons
              name="shield-check-outline"
              size={20}
              color="#29B6F6"
            />
            <Text style={styles.sectionLabel}>SECURITY</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="Create a strong password"
                style={styles.input}
                secureTextEntry={!showPassword}
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.signupBtn}
            onPress={() => router.replace("/(app)/therapy" as any)}
          >
            <Text style={styles.signupBtnText}>Sign Up</Text>
          </TouchableOpacity>

          <Text style={styles.termsText}>
            By signing up, you agree to our{" "}
            <Text style={styles.link}>Terms of Service</Text> and{" "}
            <Text style={styles.link}>Privacy Policy</Text>.
          </Text>

          <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
            <Text style={styles.loginLink}>
              Already have an account? <Text style={styles.link}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    height: 60,
    backgroundColor: "white",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  scrollContent: { padding: 25 },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 8,
  },
  heroSub: { fontSize: 14, color: "#64748B", lineHeight: 20, marginBottom: 25 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#29B6F6",
    letterSpacing: 0.5,
  },
  inputGroup: { marginBottom: 15 },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: "#1E293B" },
  guardianCard: {
    backgroundColor: "#F8FAFC",
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 10,
  },
  cardInput: {
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 15,
    color: "#1E293B",
  },
  signupBtn: {
    backgroundColor: "#29B6F6",
    height: 55,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    elevation: 2,
  },
  signupBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
  termsText: {
    textAlign: "center",
    fontSize: 11,
    color: "#64748B",
    marginTop: 20,
    lineHeight: 16,
  },
  loginLink: {
    textAlign: "center",
    fontSize: 14,
    color: "#64748B",
    marginTop: 25,
  },
  link: { color: "#29B6F6", fontWeight: "700" },
});
