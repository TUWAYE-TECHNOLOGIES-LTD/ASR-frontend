import React from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

export default function AppLayout() {
  const activeColor = '#29B6F6'; 
  const inactiveColor = '#94A3B8';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}>
      
      {/* 1. Home */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="home-outline" size={26} color={color} />
          ),
        }}
      />

      {/* 2. Let's Talk */}
      <Tabs.Screen
        name="talk" 
        options={{
          title: "Let's Talk",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="stethoscope" size={26} color={color} />
          ),
        }}
      />

      {/* 3. Therapy */}
      <Tabs.Screen
        name="therapy/index"
        options={{
          title: 'Therapy',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="microphone-outline" size={26} color={color} />
          ),
        }}
      />

      {/* 4. Settings */}
      <Tabs.Screen
        name="profile/index"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="comment-outline" size={26} color={color} />
          ),
        }}
      />

      {/* 5. Logout */}
      <Tabs.Screen
        name="logout" 
        options={{
          title: 'Logout',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="account-outline" size={26} color={color} />
          ),
        }}
      />

      {/* --- HIDE ALL OTHER AUTO-GENERATED TABS --- */}
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="practice" options={{ href: null }} />
      <Tabs.Screen name="community/index" options={{ href: null }} />
      <Tabs.Screen name="exercise" options={{ href: null }} />
      <Tabs.Screen name="feedback/index" options={{ href: null }} />
      <Tabs.Screen name="practice/index" options={{ href: null }} />
      <Tabs.Screen name="therapy/guardian" options={{ href: null }} />

    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 75,
    paddingBottom: 15,
    paddingTop: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});