import { StyleSheet, Text, View } from 'react-native';

export default function WordPracticeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Word Practice</Text>
      {/* Add word practice components here */}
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
