import { StyleSheet, Text, View } from 'react-native';

export default function TherapyDashboardScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Therapist Dashboard</Text>
      {/* Add therapist dashboard components here */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
