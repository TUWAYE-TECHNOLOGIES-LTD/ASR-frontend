import { StyleSheet, Text, View } from 'react-native';

export default function SoundPracticeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sound Practice</Text>
      {/* Add sound practice components here */}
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
