import {
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
} from "react-native";

interface PracticeCardProps extends TouchableOpacityProps {
  title: string;
  description?: string;
}

export default function PracticeCard({
  title,
  description,
  style,
  ...props
}: PracticeCardProps) {
  return (
    <TouchableOpacity style={[styles.card, style]} {...props}>
      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 3,
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.1)",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 5,
  },
  description: {
    fontSize: 14,
    color: "#666",
  },
});
