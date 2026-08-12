import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useAuthStore } from "../store/auth.store";
import { getProfile } from "../utils/profile";

const TuwayeLogo = require("../assets/images/tuwayelogo.png");
const { width } = Dimensions.get("window");

// Prevent native splash screen from hiding automatically until custom view is ready
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function AnimatedSplashScreen() {
  const router = useRouter();

  // Animations
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Hide native splash screen once React view is mounted
    SplashScreen.hideAsync().catch(() => {});

    // Entrance animation sequence
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();

    // Gentle pulse loop for the logo
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // Timer to redirect after splash display (~2.4s)
    const timer = setTimeout(async () => {
      if (useAuthStore.getState().isAuthenticated) {
        try {
          const profile = await getProfile();
          if (profile?.role === "therapist") {
            router.replace("/(therapist)/dashboard" as any);
            return;
          }
        } catch {
          // Default to home
        }
        router.replace("/(app)/home" as any);
      } else {
        router.replace("/(auth)/" as any);
      }
    }, 2400);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
  }, [fadeAnim, progressAnim, pulseAnim, router, scaleAnim]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Large Frameless Logo with Gentle Pulse */}
        <Animated.View
          style={[
            styles.logoWrapper,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Image
            source={TuwayeLogo}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Brand Title */}
        <Text style={styles.brandTitle}>
          TUWAYE <Text style={styles.brandAccent}>AI</Text>
        </Text>

        {/* Subtitle / Tagline highlighting Speech Therapy & AAC */}
        <Text style={styles.tagline}>
          AAC & Speech Therapy Intelligence
        </Text>

        {/* Sleek Animated Progress Bar */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 210,
    height: 210,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  brandTitle: {
    fontSize: 38,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -1.2,
    marginBottom: 6,
  },
  brandAccent: {
    color: "#0EA5E9",
  },
  tagline: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
    letterSpacing: 0.3,
    textAlign: "center",
    marginBottom: 36,
  },
  progressTrack: {
    width: 150,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#0EA5E9",
    borderRadius: 2,
  },
});