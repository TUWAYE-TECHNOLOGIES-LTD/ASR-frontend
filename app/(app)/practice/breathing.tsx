import { StyleSheet, Text, View } from 'react-native';

export default function BreathingExerciseScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Breathing Exercise</Text>
      {/* Add breathing exercise components here */}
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
