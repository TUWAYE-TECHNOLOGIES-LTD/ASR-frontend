import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// Note: Ensure ScreenWrapper is updated to use react-native-safe-area-context
import ScreenWrapper from '../../components/layout/ScreenWrapper'; 

export default function HomeScreen() {
  const router = useRouter();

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

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.title}>Speech Without Barriers</Text>

          <TouchableOpacity 
            style={styles.letsTalkCard}
            onPress={() => router.push('/practice')}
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
            onPress={() => router.push('/therapy')}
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

        {/* Floating Emergency Button */}
        <TouchableOpacity 
          style={styles.floatingButton}
          onPress={() => router.push('/therapy/guardian')}
        >
          <Ionicons name="call" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  logoContainer: {
    width: 44, height: 44,
    backgroundColor: '#fff', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4,
  },
  notificationButton: { padding: 8 },
  content: {
    flex: 1, paddingHorizontal: 24, justifyContent: 'center', paddingBottom: 60, 
  },
  title: {
    fontSize: 28, fontWeight: '700', color: '#00A8E8', textAlign: 'center', marginBottom: 60,
  },
  letsTalkCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#4CAF50', borderRadius: 24, padding: 20, marginBottom: 20, elevation: 4,
  },
  therapyCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#00A8E8', borderRadius: 24, padding: 20, elevation: 4,
  },
  iconCircle: {
    width: 56, height: 56, backgroundColor: '#fff', borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', marginRight: 16,
  },
  cardText: { flex: 1, fontSize: 22, fontWeight: '700', color: '#fff' },
  cardTextSmall: { fontSize: 20, fontWeight: '700', color: '#fff' },
  therapyTextContainer: { flex: 1 },
  therapySubtitle: { fontSize: 14, color: '#fff', opacity: 0.8 },
  floatingButton: {
    position: 'absolute', bottom: 20, right: 20, width: 60, height: 60,
    backgroundColor: '#FF4081', borderRadius: 30,
    justifyContent: 'center', alignItems: 'center', elevation: 5, zIndex: 999,
  },
});