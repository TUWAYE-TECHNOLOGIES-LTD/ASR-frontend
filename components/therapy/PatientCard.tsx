import { StyleSheet, Text, TouchableOpacity } from 'react-native';

interface PatientCardProps {
  name: string;
  lastSession?: string;
  onPress?: () => void;
}

export default function PatientCard({ name, lastSession, onPress }: PatientCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <Text style={styles.name}>{name}</Text>
      {lastSession && <Text style={styles.session}>Last session: {lastSession}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
  },
  session: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
});
