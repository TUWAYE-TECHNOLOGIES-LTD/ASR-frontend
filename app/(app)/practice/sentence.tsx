import { StyleSheet, Text, View } from 'react-native';

export default function SentencePracticeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sentence Practice</Text>
      {/* Add sentence practice components here */}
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
