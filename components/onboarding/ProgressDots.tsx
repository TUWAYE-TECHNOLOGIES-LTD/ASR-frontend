import React from 'react';
import { StyleSheet, View } from 'react-native';

interface ProgressDotsProps {
  /** Total number of onboarding steps */
  total: number;
  /** Zero-based index of the current step */
  current: number;
  activeColor?: string;
  inactiveColor?: string;
}

export function ProgressDots({
  total,
  current,
  activeColor = '#0EA5E9',
  inactiveColor = '#E2E8F0',
}: ProgressDotsProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === current
              ? [styles.dotActive, { backgroundColor: activeColor }]
              : [styles.dotInactive, { backgroundColor: inactiveColor }],
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 22,
  },
  dotInactive: {
    width: 8,
  },
});
