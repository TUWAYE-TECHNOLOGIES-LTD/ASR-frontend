import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to ASR App</Text>
      <Text style={styles.subtitle}>Speech Practice Made Easy</Text>
      <Link href="/(auth)/login" style={styles.link}>
        <Text>Login</Text>
      </Link>
      <Link href="/(auth)/signup" style={styles.link}>
        <Text>Sign Up</Text>
      </Link>
      <Link href="/(app)/practice/word" style={styles.link}>
        <Text>Go to word practice(dev)</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 40,
  },
  link: {
    marginVertical: 10,
    padding: 15,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    minWidth: 200,
    textAlign: 'center',
  },
});
