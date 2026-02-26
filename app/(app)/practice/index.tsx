import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function PracticeHubScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Practice Hub</Text>
      <Link href="/(app)/practice/sound" style={styles.card}>
        <Text style={styles.cardText}>Sound Practice</Text>
      </Link>
      <Link href="/(app)/practice/word" style={styles.card}>
        <Text style={styles.cardText}>Word Practice</Text>
      </Link>
      <Link href="/(app)/practice/sentence" style={styles.card}>
        <Text style={styles.cardText}>Sentence Practice</Text>
      </Link>
      <Link href="/(app)/practice/breathing" style={styles.card}>
        <Text style={styles.cardText}>Breathing Exercise</Text>
      </Link>
      <Link href="/(app)/practice/voice" style={styles.card}>
        <Text style={styles.cardText}>Voice Recording</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  card: {
    padding: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    marginBottom: 15,
  },
  cardText: {
    fontSize: 18,
    fontWeight: '600',
  },
});
