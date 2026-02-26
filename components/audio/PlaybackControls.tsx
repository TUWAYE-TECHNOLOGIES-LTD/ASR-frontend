import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface PlaybackControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
}

export default function PlaybackControls({ isPlaying, onPlayPause }: PlaybackControlsProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onPlayPause}>
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#007AFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
});
