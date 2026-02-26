import { Image, StyleSheet, View, ViewStyle } from 'react-native';

interface AvatarProps {
  source?: { uri: string };
  size?: number;
  style?: ViewStyle;
}

export default function Avatar({ source, size = 50, style }: AvatarProps) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }, style]}>
      {source && <Image source={source} style={styles.image} />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: '#ddd',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
