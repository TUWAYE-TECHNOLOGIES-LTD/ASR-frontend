import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthGuard } from "../../components/auth/AuthGuard";

export default function TherapistLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const tabBarHeight = (tablet ? 72 : 60) + insets.bottom;

  return (
    <AuthGuard>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#FFFFFF",
          tabBarInactiveTintColor: "rgba(255,255,255,0.6)",
          tabBarStyle: [
            styles.tabBar,
            { height: tabBarHeight, paddingBottom: insets.bottom + 6 },
          ],
          tabBarItemStyle: tablet ? { maxWidth: 220 } : undefined,
          tabBarLabelStyle: [styles.tabLabel, tablet && styles.tabletTabLabel],
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: "Patients",
            tabBarIcon: ({ color }) => (
              <MaterialCommunityIcons name="account-group" size={26} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="earnings"
          options={{
            title: "Earnings",
            tabBarIcon: ({ color }) => (
              <MaterialCommunityIcons name="wallet-outline" size={26} color={color} />
            ),
          }}
        />
        
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ color }) => (
              <MaterialCommunityIcons name="account-cog-outline" size={26} color={color} />
            ),
          }}
        />

        <Tabs.Screen name="assign-task" options={{ href: null }} />
        <Tabs.Screen name="guided-learning" options={{ href: null }} />
        <Tabs.Screen name="edit-details" options={{ href: null }} />
        <Tabs.Screen name="patient/[id]" options={{ href: null }} />
      </Tabs>
    </AuthGuard>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 10,
    backgroundColor: "#29B6F6", // matching therapist theme blue
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  tabletTabLabel: { fontSize: 14 },
});
