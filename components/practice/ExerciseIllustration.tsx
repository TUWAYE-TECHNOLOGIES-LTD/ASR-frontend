import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';

interface ExerciseIllustrationProps {
  url?: string;
  fallbackIcon?: string;
  style?: ViewStyle;
  isPlaying?: boolean;
}

export default function ExerciseIllustration({ 
  url, 
  fallbackIcon = 'medical-outline', 
  style,
  isPlaying = true 
}: ExerciseIllustrationProps) {
  const lottieRef = useRef<LottieView>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isPlaying) {
      lottieRef.current?.play();
    } else {
      lottieRef.current?.pause();
    }
  }, [isPlaying]);

  const isLottie = url?.toLowerCase().endsWith('.json');

  if (!url || error) {
    return (
      <View style={[styles.fallbackContainer, style]}>
        <Ionicons name={fallbackIcon as any} size={48} color={colors.primary} />
      </View>
    );
  }

  if (isLottie) {
    return (
      <View style={[styles.container, style]}>
        <LottieView
          ref={lottieRef}
          source={{ uri: url }}
          autoPlay={isPlaying}
          loop
          style={styles.lottie}
          onAnimationFailure={() => setError(true)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Image 
        source={{ uri: url }} 
        style={styles.image} 
        contentFit="contain"
        onError={() => setError(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  fallbackContainer: {
    width: '100%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
