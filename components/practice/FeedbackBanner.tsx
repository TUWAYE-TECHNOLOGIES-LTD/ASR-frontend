import { StyleSheet, Text, View } from 'react-native';

interface FeedbackBannerProps {
  type: 'success' | 'error';
  message: string;
}

export default function FeedbackBanner({ type, message }: FeedbackBannerProps) {
  return (
    <View style={[styles.banner, type === 'success' ? styles.success : styles.error]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 15,
    borderRadius: 8,
    marginVertical: 10,
  },
  success: {
    backgroundColor: '#4CAF50',
  },
  error: {
    backgroundColor: '#F44336',
  },
  text: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '600',
  },
});
