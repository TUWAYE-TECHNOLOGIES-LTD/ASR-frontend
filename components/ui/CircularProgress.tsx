import { StyleSheet, Text, View } from 'react-native';

interface CircularProgressProps {
  progress: number; // 0 to 100
  size?: number;
}

export default function CircularProgress({ progress, size = 100 }: CircularProgressProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Text style={styles.text}>{Math.round(progress)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 4,
    borderColor: '#007AFF',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
