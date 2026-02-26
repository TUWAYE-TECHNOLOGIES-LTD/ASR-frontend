import { StyleSheet, Text, TextProps } from 'react-native';

interface ExerciseTimerProps extends TextProps {
  seconds: number;
}

export default function ExerciseTimer({ seconds, style, ...props }: ExerciseTimerProps) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <Text style={[styles.timer, style]} {...props}>
      {String(minutes).padStart(2, '0')}:{String(secs).padStart(2, '0')}
    </Text>
  );
}

const styles = StyleSheet.create({
  timer: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
