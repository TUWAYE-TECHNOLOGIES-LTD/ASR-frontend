import { StyleSheet, View, ViewProps } from "react-native";

export default function Card({ children, style, ...props }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    elevation: 3,
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.1)",
  },
});
