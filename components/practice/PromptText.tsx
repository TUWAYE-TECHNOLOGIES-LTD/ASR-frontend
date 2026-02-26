import { StyleSheet, Text, TextProps } from 'react-native';

interface PromptTextProps extends TextProps {
  text: string;
}

export default function PromptText({ text, style, ...props }: PromptTextProps) {
  return (
    <Text style={[styles.prompt, style]} {...props}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  prompt: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    padding: 20,
  },
});
