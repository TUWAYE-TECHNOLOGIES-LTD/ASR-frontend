import { StyleSheet, Text, TouchableOpacity } from "react-native";

interface PatientCardProps {
  name: string;
  lastSession?: string;
  onPress?: () => void;
}

export default function PatientCard({
  name,
  lastSession,
  onPress,
}: PatientCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <Text style={styles.name}>{name}</Text>
      {lastSession && (
        <Text style={styles.session}>Last session: {lastSession}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 3,
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.1)",
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
  },
  session: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
});
