import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

interface RecordButtonProps {
  isRecording: boolean;
  onPress: () => void;
  style?: ViewStyle;
}

export default function RecordButton({ isRecording, onPress, style }: RecordButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, isRecording && styles.recording, style]}
      onPress={onPress}
    >
      <Ionicons name={isRecording ? 'stop' : 'mic'} size={32} color="#fff" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recording: {
    backgroundColor: '#F44336',
  },
});
