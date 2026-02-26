import { StyleSheet, Text, View } from 'react-native';

export default function VoiceRecordingScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Voice Recording</Text>
      {/* Add voice recording components here */}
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
