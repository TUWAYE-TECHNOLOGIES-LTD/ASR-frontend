import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";

export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        // --- 1. THE "TUWAYE AI" CUSTOM HEADER ---
        headerTitle: () => (
          <View style={styles.headerContainer}>
            <Text style={styles.headerBrand}>
              TUWAYE <Text style={styles.headerAccent}>AI</Text>
            </Text>
          </View>
        ),
        headerStyle: {
          backgroundColor: "#F8FAFC",
          height: 110, // Taller header to give "Upper Space" breathing room
          shadowColor: "transparent", // Removes the line
          elevation: 0,
        },
        headerTitleAlign: "center",

        // --- 2. FLOATING TAB BAR ---
        tabBarStyle: {
          position: "absolute",
          bottom: Platform.OS === "ios" ? 30 : 20,
          left: 20,
          right: 20,
          height: 72,
          borderRadius: 24,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 0,
          // Premium Shadow
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          elevation: 8,
          paddingBottom: Platform.OS === "ios" ? 25 : 12,
          paddingTop: 12,
        },
        tabBarActiveTintColor: "#0EA5E9",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarLabelStyle: {
          fontWeight: "800",
          fontSize: 10,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          href: "/(auth)/",
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "home-variant" : "home-variant-outline"}
              size={26}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="talk"
        options={{
          title: "Talk",
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "message-text" : "message-text-outline"}
              size={26}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="therapy/index"
        options={{
          title: "Therapy",
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.centerAction,
                { backgroundColor: focused ? "#0EA5E9" : "#0F172A" },
              ]}
            >
              <MaterialCommunityIcons
                name="microphone"
                size={28}
                color="white"
              />
            </View>
          ),
          tabBarLabel: () => null,
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "cog" : "cog-outline"}
              size={26}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="logout"
        options={{
          title: "Exit",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="logout-variant"
              size={26}
              color={color}
            />
          ),
        }}
      />

      {/* Hidden Routes Logic */}
      {[
        "exercise",
        "practice",
        "community/index",
        "feedback/index",
        "profile/index",
        "therapy/guardian",
      ].map((route) => (
        <Tabs.Screen key={route} name={route as any} options={{ href: null }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  // Custom Header Styles
  headerContainer: {
    paddingTop: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerBrand: {
    fontSize: 24,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -1,
  },
  headerAccent: {
    color: "#0EA5E9",
  },

  // Central Therapy Button
  centerAction: {
    width: 58,
    height: 58,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -35, // This makes it "pop" out of the tab bar
    borderWidth: 5,
    borderColor: "#F8FAFC",
    // Shadow for the floating button
    shadowColor: "#0EA5E9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});
