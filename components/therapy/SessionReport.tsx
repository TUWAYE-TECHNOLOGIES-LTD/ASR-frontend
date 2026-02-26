import { StyleSheet, Text, View } from 'react-native';

interface SessionReportProps {
  date: string;
  score: number;
  duration: number;
}

export default function SessionReport({ date, score, duration }: SessionReportProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.date}>{date}</Text>
      <Text style={styles.score}>Score: {score}%</Text>
      <Text style={styles.duration}>Duration: {duration} min</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  date: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  score: {
    fontSize: 14,
    color: '#666',
  },
  duration: {
    fontSize: 14,
    color: '#666',
  },
});
