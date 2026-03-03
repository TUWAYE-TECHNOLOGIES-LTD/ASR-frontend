// FILE: app/(app)/_layout.tsx
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/**
 * MAIN APP LAYOUT (Authenticated)
 * This file controls the bottom navigation bar.
 */
export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        // Global styling for the tab bar
        tabBarActiveTintColor: '#29B6F6',   // Bright blue for active tab
        tabBarInactiveTintColor: '#94A3B8', // Grey for inactive tabs
        tabBarStyle: {
          height: 70,
          paddingBottom: 10,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E2E8F0',
        },
        headerShown: true,
        headerStyle: { backgroundColor: '#F9FAFB' },
        headerTitleStyle: { fontWeight: '700', color: '#1E293B' },
      }}
    >
      {/* 1. HOME */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="home-variant-outline" size={28} color={color} />
          ),
        }}
      />

      {/* 2. LET'S TALK */}
      <Tabs.Screen
        name="talk"
        options={{
          title: "Let's Talk",
          headerTitle: "Conversation",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="chat-processing-outline" size={28} color={color} />
          ),
        }}
      />

      {/* 3. THERAPY */}
      <Tabs.Screen
        name="therapy/index"
        options={{
          title: 'Therapy',
          headerTitle: 'Therapy Dashboard',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="microphone-outline" size={28} color={color} />
          ),
        }}
      />

      {/* 4. SETTINGS */}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="cog-outline" size={28} color={color} />
          ),
        }}
      />

      {/* 5. LOGOUT */}
      <Tabs.Screen
        name="logout"
        options={{
          title: 'Logout',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="logout" size={28} color={color} />
          ),
        }}
      />

      {/* --- HIDDEN ROUTES --- */}
      {/* These screens exist in your folder but we hide them from the nav bar using href: null */}
      {/* Names below match exactly what was shown in your terminal logs */}
      
      <Tabs.Screen 
        name="exercise" 
        options={{ href: null }} 
      />
      
      <Tabs.Screen 
        name="practice" 
        options={{ href: null }} 
      />

      <Tabs.Screen 
        name="community/index" 
        options={{ href: null }} 
      />

      <Tabs.Screen 
        name="feedback/index" 
        options={{ href: null }} 
      />

      <Tabs.Screen 
        name="profile/index" 
        options={{ href: null }} 
      />

      <Tabs.Screen 
        name="therapy/guardian" 
        options={{ href: null }} 
      />

    </Tabs>
  );
}