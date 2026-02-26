import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface GuardianAlertProps {
  message: string;
  onDismiss?: () => void;
}

export default function GuardianAlert({ message, onDismiss }: GuardianAlertProps) {
  return (
    <View style={styles.alert}>
      <Text style={styles.message}>{message}</Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss}>
          <Text style={styles.dismiss}>Dismiss</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    backgroundColor: '#FF9800',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  message: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 10,
  },
  dismiss: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
