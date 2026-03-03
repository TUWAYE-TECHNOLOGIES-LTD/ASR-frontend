import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Ionicons name="chatbubble" size={28} color="#00A8E8" />
        </View>
        <TouchableOpacity style={styles.notificationButton}>
          <Ionicons name="notifications-outline" size={28} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.title}>Speech Without Barriers</Text>

        {/* Let's Talk Card */}
        <TouchableOpacity 
          style={styles.letsTalkCard}
          onPress={() => router.push('/practice')}
          activeOpacity={0.8}
        >
          <View style={styles.letsTalkIconContainer}>
            <Ionicons name="mic" size={32} color="#4CAF50" />
          </View>
          <Text style={styles.letsTalkText}>Lets Talk</Text>
          <Ionicons name="chevron-forward" size={24} color="#fff" style={styles.chevron} />
        </TouchableOpacity>

        {/* Therapy Services Card */}
        <TouchableOpacity 
          style={styles.therapyCard}
          onPress={() => router.push('/therapy')}
          activeOpacity={0.8}
        >
          <View style={styles.therapyIconContainer}>
            <Ionicons name="heart-circle" size={40} color="#00A8E8" />
          </View>
          <View style={styles.therapyTextContainer}>
            <Text style={styles.therapyTitle}>Therapy Services</Text>
            <Text style={styles.therapySubtitle}>Personalized speech practice</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#fff" style={styles.chevron} />
        </TouchableOpacity>
      </View>

      {/* Floating Call Button */}
      <TouchableOpacity 
        style={styles.floatingButton}
        activeOpacity={0.8}
      >
        <Ionicons name="call" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F9FC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  logoContainer: {
    width: 48,
    height: 48,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#00A8E8',
    textAlign: 'center',
    marginBottom: 80,
  },
  letsTalkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  letsTalkIconContainer: {
    width: 64,
    height: 64,
    backgroundColor: '#fff',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  letsTalkText: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  chevron: {
    marginLeft: 8,
  },
  therapyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A8E8',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  therapyIconContainer: {
    width: 64,
    height: 64,
    backgroundColor: '#fff',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  therapyTextContainer: {
    flex: 1,
  },
  therapyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  therapySubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
