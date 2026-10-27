import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { getProfile, UserProfile } from "../../../utils/profile";

export default function GuardianScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sosMessage, setSosMessage] = useState("Emergency: I need assistance. Please call me or come to my location as soon as possible.");

  // Load profile when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        setIsLoading(true);
        try {
          const userProfile = await getProfile();
          setProfile(userProfile);
          
          // Fetch dynamic SOS message
          const { supabase } = require("../../../lib/supabase");
          if (supabase) {
            const { data, error } = await supabase
              .from('app_settings')
              .select('value')
              .eq('key', 'app_content')
              .single();
              
            if (!error && data?.value?.sosMessage) {
              setSosMessage(data.value.sosMessage);
            }
          }
        } catch (error) {
          console.error("Error loading data:", error);
        } finally {
          setIsLoading(false);
        }
      };

      loadData();
    }, []),
  );

  const handleCall = useCallback(async () => {
    if (!profile?.guardianPhone) {
      Alert.alert(
        "No Emergency Contact",
        "Please add your guardian's phone number in your profile first.",
        [
          {
            text: "Go to Profile",
            onPress: () => router.push("/(app)/settings" as any),
          },
          { text: "Cancel", style: "cancel" },
        ],
      );
      return;
    }

    // Haptic feedback
    Vibration.vibrate(100);

    // Format phone number for dialing (remove spaces/dashes)
    const phoneNumber = profile.guardianPhone.replace(/[^\d+]/g, "");
    const phoneUrl = `tel:${phoneNumber}`;

    try {
      const canOpen = await Linking.canOpenURL(phoneUrl);
      if (canOpen) {
        await Linking.openURL(phoneUrl);
      } else {
        Alert.alert("Error", "Cannot open dialer on this device");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open dialer");
      console.error("Error opening dialer:", error);
    }
  }, [profile, router]);

  const handleText = useCallback(async () => {
    if (!profile?.guardianPhone) return;

    Vibration.vibrate(100);
    const phoneNumber = profile.guardianPhone.replace(/[^\d+]/g, "");
    
    // Platform-specific SMS URL formatting
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const smsUrl = `sms:${phoneNumber}${separator}body=${encodeURIComponent(sosMessage)}`;

    try {
      const canOpen = await Linking.canOpenURL(smsUrl);
      if (canOpen) {
        await Linking.openURL(smsUrl);
      } else {
        Alert.alert("Error", "Cannot open messaging app on this device");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open messaging app");
      console.error("Error opening SMS:", error);
    }
  }, [profile, sosMessage]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/therapy" as any)}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency Contact</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.centerContent}>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : profile?.guardianPhone ? (
          <>
            {/* Alert Banner */}
            <View style={styles.alertBanner}>
              <MaterialCommunityIcons
                name="alert-circle"
                size={32}
                color="#DC2626"
              />
              <Text style={styles.alertText}>Emergency Contact</Text>
            </View>

            {/* Contact Card */}
            <View style={styles.contactCard}>
              {/* Guardian Avatar */}
              <View style={styles.avatarContainer}>
                <View style={styles.avatarCircle}>
                  <MaterialCommunityIcons
                    name="account"
                    size={48}
                    color={colors.white}
                  />
                </View>
              </View>

              {/* Guardian Name */}
              <Text style={styles.guardianName}>
                {profile.guardianName || "Guardian"}
              </Text>

              {/* Relationship */}
              {profile.guardianRelationship && (
                <Text style={styles.relationship}>
                  {profile.guardianRelationship}
                </Text>
              )}

              {/* Phone Number Display */}
              <View style={styles.phoneContainer}>
                <MaterialCommunityIcons
                  name="phone"
                  size={20}
                  color="#DC2626"
                />
                <Text style={styles.phoneNumber}>{profile.guardianPhone}</Text>
              </View>
            </View>

            {/* Emergency Action Buttons */}
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity
                style={styles.callButton}
                onPress={handleCall}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons
                  name="phone-in-talk"
                  size={36}
                  color={colors.white}
                />
                <Text style={styles.callButtonText}>CALL GUARDIAN</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.textButton}
                onPress={handleText}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons
                  name="message-alert"
                  size={36}
                  color={colors.white}
                />
                <Text style={styles.callButtonText}>TEXT GUARDIAN</Text>
              </TouchableOpacity>
            </View>

            {/* Last Updated */}
            <View style={styles.infoBox}>
              <MaterialCommunityIcons
                name="information-outline"
                size={18}
                color={colors.textSecondary}
              />
              <Text style={styles.infoText}>
                Make sure your emergency contact is up to date. Update it
                anytime in your profile settings.
              </Text>
            </View>

            {/* Edit Profile Link */}
            <TouchableOpacity
              style={styles.editLink}
              onPress={() => router.push("/(app)/settings" as any)}
            >
              <MaterialCommunityIcons
                name="pencil"
                size={18}
                color={colors.primary}
              />
              <Text style={styles.editLinkText}>Edit Guardian Contact</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* Empty State */}
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <MaterialCommunityIcons
                  name="phone-remove"
                  size={48}
                  color="#CBD5E1"
                />
              </View>
              <Text style={styles.emptyTitle}>No Emergency Contact</Text>
              <Text style={styles.emptyDescription}>
                Please add your guardian&apos;s contact information in your profile
                to set up emergency calling.
              </Text>

              <TouchableOpacity
                style={styles.setupButton}
                onPress={() => router.push("/(app)/settings" as any)}
              >
                <MaterialCommunityIcons
                  name="account-edit"
                  size={20}
                  color={colors.white}
                />
                <Text style={styles.setupButtonText}>Go to Profile</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 300,
  },
  loadingText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
  alertBanner: {
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#DC2626",
  },
  alertText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: "#DC2626",
    flex: 1,
  },
  contactCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  avatarContainer: {
    marginBottom: spacing.lg,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  guardianName: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  relationship: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: 8,
  },
  phoneNumber: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  actionButtonsContainer: {
    gap: spacing.md,
  },
  callButton: {
    backgroundColor: "#DC2626",
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  textButton: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  callButtonText: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.white,
    letterSpacing: 1,
  },
  infoBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
    padding: spacing.md,
    flexDirection: "row",
    gap: spacing.sm,
  },
  infoText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    flex: 1,
  },
  editLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  editLinkText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.xl,
    lineHeight: 20,
    paddingHorizontal: spacing.md,
  },
  setupButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  setupButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
});
