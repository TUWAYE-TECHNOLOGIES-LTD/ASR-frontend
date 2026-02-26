import { StyleSheet, Text, View } from 'react-native';

interface ScoreDisplayProps {
  score: number; // 0 to 100
}

export default function ScoreDisplay({ score }: ScoreDisplayProps) {
  const getColor = () => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#F44336';
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.score, { color: getColor() }]}>{score}%</Text>
      <Text style={styles.label}>Accuracy</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  score: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 16,
    color: '#666',
  },
});
