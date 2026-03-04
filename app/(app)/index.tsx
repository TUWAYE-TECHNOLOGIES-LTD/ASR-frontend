import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.chatIcon}>
          <Ionicons name="chatbubble-outline" size={24} color="#00A8E8" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.notificationButton}>
          <Ionicons name="notifications-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Title */}
      <Text style={styles.title}>Speech Without Barriers</Text>

      {/* Tip Card */}
      <View style={styles.tipCard}>
        <View style={styles.tipIcon}>
          <Text style={styles.tipEmoji}>😊</Text>
        </View>
        <Text style={styles.tipText}>
          Tip: Practice just 5 minutes today{'\n'}for big results!
        </Text>
      </View>

      {/* Let's Talk Card */}
      <TouchableOpacity 
        style={styles.letsTalkCard}
        onPress={() => router.push('/practice')}
        activeOpacity={0.9}
      >
        <View style={styles.letsTalkIconContainer}>
          <Ionicons name="mic" size={32} color="#4CAF50" />
        </View>
        <Text style={styles.letsTalkText}>Lets Talk</Text>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Calm Breathing Card */}
      <View style={styles.breathingCard}>
        <View style={styles.breathingIcon}>
          <Ionicons name="water-outline" size={24} color="#00A8E8" />
        </View>
        <Text style={styles.breathingText}>Calm Breathing{'\n'}Exercise</Text>
      </View>

      {/* Therapy Services Card */}
      <TouchableOpacity 
        style={styles.therapyCard}
        onPress={() => router.push('/therapy')}
        activeOpacity={0.9}
      >
        <View style={styles.therapyIconContainer}>
          <Ionicons name="heart-circle-outline" size={40} color="#fff" />
        </View>
        <View style={styles.therapyTextContainer}>
          <Text style={styles.therapyTitle}>Therapy Services</Text>
          <Text style={styles.therapySubtitle}>Personalized speech practice</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Floating Call Button */}
      <TouchableOpacity 
        style={styles.floatingButton}
        activeOpacity={0.8}
      >
        <Ionicons name="call" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F4F8',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  chatIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#D6EFF7',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationButton: {
    width: 44,
    height: 44,
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#8B6F47',
    textAlign: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  tipIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#FFF8E1',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tipEmoji: {
    fontSize: 24,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  letsTalkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  letsTalkIconContainer: {
    width: 56,
    height: 56,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  letsTalkText: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  breathingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    alignSelf: 'flex-end',
    marginRight: 20,
    maxWidth: '60%',
  },
  breathingIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  breathingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    lineHeight: 20,
  },
  therapyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A8E8',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#00A8E8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  therapyIconContainer: {
    width: 56,
    height: 56,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  therapyTextContainer: {
    flex: 1,
  },
  therapyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  therapySubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.95)',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 64,
    height: 64,
    backgroundColor: '#E91E63',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E91E63',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
