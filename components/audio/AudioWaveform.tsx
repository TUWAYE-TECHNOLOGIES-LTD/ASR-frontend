import { StyleSheet, View } from 'react-native';

export default function AudioWaveform() {
  return (
    <View style={styles.container}>
      {/* Add waveform visualization here */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 60,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
});
