import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthGuard } from "../../components/auth/AuthGuard";
import { useLang } from "../../contexts/LanguageContext";

import { OfflineBanner } from "../../components/ui/OfflineBanner";
import { View } from "react-native";

export default function AppLayout() {
  const activeColor = "#FFFFFF";
  const inactiveColor = "rgba(255,255,255,0.6)";
  const insets = useSafeAreaInsets();
  const tabBarHeight = 60 + insets.bottom;
  const { t } = useLang();

  return (
    <AuthGuard>
      <View style={{ flex: 1 }}>
        <OfflineBanner />
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: activeColor,
            tabBarInactiveTintColor: inactiveColor,
            tabBarStyle: [
              styles.tabBar,
              { height: tabBarHeight, paddingBottom: insets.bottom + 6 },
            ],
            tabBarLabelStyle: styles.tabLabel,
          }}
        >
          <Tabs.Screen
            name="home"
            options={{
              title: t("nav_home"),
              tabBarIcon: ({ color }) => (
                <MaterialCommunityIcons name="home" size={26} color={color} />
              ),
            }}
          />

          <Tabs.Screen name="talk" options={{ title: t("nav_talk"), href: null }} />

          <Tabs.Screen
            name="communication/index"
            options={{
              title: t("nav_talk"),
              tabBarIcon: ({ color }) => (
                <MaterialCommunityIcons name="microphone" size={26} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="therapy/index"
            options={{
              title: t("nav_therapy"),
              tabBarIcon: ({ color }) => (
                <MaterialCommunityIcons
                  name="medical-bag"
                  size={26}
                  color={color}
                />
              ),
            }}
          />

          <Tabs.Screen
            name="settings"
            options={{
              title: t("nav_settings"),
              tabBarIcon: ({ color }) => (
                <MaterialCommunityIcons
                  name="account-cog-outline"
                  size={26}
                  color={color}
                />
              ),
            }}
          />

          <Tabs.Screen
            name="logout"
            options={{
              title: t("nav_logout"),
              tabBarIcon: ({ color }) => (
                <MaterialCommunityIcons name="logout" size={26} color={color} />
              ),
            }}
          />

          {/* --- HIDE ALL OTHER AUTO-GENERATED TABS --- */}
          <Tabs.Screen name="subscription" options={{ href: null }} />
          <Tabs.Screen name="practice" options={{ href: null }} />
          <Tabs.Screen name="exercise" options={{ href: null }} />
          <Tabs.Screen name="exercise/index" options={{ href: null }} />
          <Tabs.Screen name="profile" options={{ href: null }} />
          <Tabs.Screen name="profile/index" options={{ href: null }} />
          <Tabs.Screen name="profile/index-fixed" options={{ href: null }} />
          <Tabs.Screen name="profile/edit-details" options={{ href: null }} />
          <Tabs.Screen name="profile/feedback" options={{ href: null }} />
          <Tabs.Screen name="practice/mouth" options={{ href: null }} />
          <Tabs.Screen name="practice/sound" options={{ href: null }} />
          <Tabs.Screen name="practice/word" options={{ href: null }} />
          <Tabs.Screen name="practice/sentence" options={{ href: null }} />
          <Tabs.Screen name="practice/breathing" options={{ href: null }} />
          <Tabs.Screen name="practice/voice" options={{ href: null }} />
          <Tabs.Screen name="practice/music" options={{ href: null }} />
          <Tabs.Screen name="practice/mindset" options={{ href: null }} />
          <Tabs.Screen name="notifications" options={{ href: null }} />
          <Tabs.Screen name="feedback/index" options={{ href: null }} />
          <Tabs.Screen name="therapy/guardian" options={{ href: null }} />
          <Tabs.Screen name="edit-details" options={{ href: null }} />
          <Tabs.Screen name="therapy/session-review" options={{ href: null }} />
          <Tabs.Screen name="community/index" options={{ href: null }} />
        </Tabs>
      </View>
    </AuthGuard>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 10,
    backgroundColor: "#00A8E8",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
});
