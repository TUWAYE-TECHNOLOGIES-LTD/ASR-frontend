import { StyleSheet, View } from 'react-native';

export default function TabBar({ children }: { children: React.ReactNode }) {
  return <View style={styles.tabBar}>{children}</View>;
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: 10,
  },
});
