import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import ScreenWrapper from '../components/layout/ScreenWrapper'; 

export default function HomeScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('home');

  const handleTabPress = (tab: string, route: string) => {
    setActiveTab(tab);
    if (route) {
      router.push(route as any);
    }
  };

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="chatbubble" size={24} color="#00A8E8" />
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={26} color="#333" />
          </TouchableOpacity>
        </View>

        {/* Main Dashboard */}
        <View style={styles.content}>
          <Text style={styles.title}>Speech Without Barriers</Text>

          <TouchableOpacity 
            style={styles.letsTalkCard}
            onPress={() => router.push('/(app)/practice' as any)}
            activeOpacity={0.9}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="mic" size={30} color="#4CAF50" />
            </View>
            <Text style={styles.cardText}>Let's Talk</Text>
            <Ionicons name="chevron-forward" size={24} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.therapyCard}
            onPress={() => router.push('/(app)/therapy' as any)}
            activeOpacity={0.9}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="heart" size={30} color="#00A8E8" />
            </View>
            <View style={styles.therapyTextContainer}>
              <Text style={styles.cardTextSmall}>Therapy Services</Text>
              <Text style={styles.therapySubtitle}>Personalized speech practice</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Floating Button */}
        <TouchableOpacity 
          style={styles.floatingButton}
          onPress={() => router.push('/(app)/therapy/guardian' as any)}
        >
          <Ionicons name="call" size={28} color="#fff" />
        </TouchableOpacity>

        {/* BOTTOM NAV BAR - ALIGNMENT FIXED */}
        <View style={styles.bottomNav}>
          <NavButton 
            name="home" 
            label="Home" 
            active={activeTab === 'home'} 
            onPress={() => handleTabPress('home', '/home')} 
          />
          <NavButton 
            name="chatbubble" 
            label="Practice" 
            active={activeTab === 'talk'} 
            onPress={() => handleTabPress('talk', '/(app)/practice')} 
          />
          <NavButton 
            name="stats-chart" 
            label="Feedback" 
            active={activeTab === 'log'} 
            onPress={() => handleTabPress('log', '/(app)/feedback')} 
          />
          <NavButton 
            name="person" 
            label="Profile" 
            active={activeTab === 'set'} 
            onPress={() => handleTabPress('set', '/(app)/profile')} 
          />
        </View>
      </View>
    </ScreenWrapper>
  );
}

function NavButton({ name, label, active, onPress }: any) {
  return (
    <TouchableOpacity style={styles.navItem} onPress={onPress} activeOpacity={1}>
      <View style={styles.navIconContainer}>
        <Ionicons 
          name={active ? name : `${name}-outline`} 
          size={24} 
          color={active ? "#00A8E8" : "#9E9E9E"} 
        />
        <Text style={[styles.navText, active && styles.navTextActive]}>
          {label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  logoContainer: {
    width: 44,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  notificationButton: { padding: 8 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    // Added padding to ensure content doesn't hit the nav bar
    paddingBottom: Platform.OS === 'ios' ? 100 : 80, 
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#00A8E8',
    textAlign: 'center',
    marginBottom: 60,
  },
  letsTalkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    elevation: 4,
  },
  therapyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A8E8',
    borderRadius: 24,
    padding: 20,
    elevation: 4,
  },
  iconCircle: {
    width: 56,
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardText: { flex: 1, fontSize: 22, fontWeight: '700', color: '#fff' },
  cardTextSmall: { fontSize: 20, fontWeight: '700', color: '#fff' },
  therapyTextContainer: { flex: 1 },
  therapySubtitle: { fontSize: 14, color: '#fff', opacity: 0.8 },
  
  // FIXED NAVIGATION STYLES
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    // Absolute positioning can be tricky; height + padding is key
    height: Platform.OS === 'ios' ? 90 : 70, 
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    // Use elevation for Android and Shadow for iOS to lift it
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  navItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    // On iOS, we push the content up slightly to stay away from the home bar
    paddingBottom: Platform.OS === 'ios' ? 15 : 0, 
  },
  navText: {
    fontSize: 11,
    color: '#9E9E9E',
    marginTop: 4,
    fontWeight: '500',
  },
  navTextActive: {
    color: '#00A8E8',
    fontWeight: '700',
  },
  floatingButton: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 110 : 90, 
    right: 20,
    width: 60,
    height: 60,
    backgroundColor: '#FF4081',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    zIndex: 1000,
  },
});