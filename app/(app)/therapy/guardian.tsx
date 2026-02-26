import { StyleSheet, Text, View } from 'react-native';

export default function GuardianScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Guardian / Emergency View</Text>
      {/* Add guardian components here */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
