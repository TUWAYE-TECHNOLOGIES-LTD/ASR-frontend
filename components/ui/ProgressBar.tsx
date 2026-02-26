import { StyleSheet, View, ViewStyle } from 'react-native';

interface ProgressBarProps {
  progress: number; // 0 to 1
  style?: ViewStyle;
}

export default function ProgressBar({ progress, style }: ProgressBarProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.fill, { width: `${Math.min(progress * 100, 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
});
