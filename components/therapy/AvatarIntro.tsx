import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAvatarType } from "../../hooks/useAvatarType";
import { AvatarType } from "./SpeakingAvatar";

const { width, height } = Dimensions.get("window");

// ── Avatar names ──────────────────────────────────────────────────────────────
const AVATAR_NAMES: Record<AvatarType, string> = {
  lady: "Lora",
  man:  "David",
  kid:  "Gavi",
};

// ── Intro messages per exercise type ─────────────────────────────────────────
const INTRO_MESSAGES: Record<string, (name: string) => string> = {
  sound:     (n) => `Hi! I'm ${n}. Let's practise individual sounds together. Listen carefully, then repeat after me!`,
  word:      (n) => `Hey there! I'm ${n}. We're going to practise words today. I'll say each word — your job is to repeat it clearly!`,
  sentence:  (n) => `Hello! I'm ${n}. Today we'll practise full sentences. Listen to how I say each one, then try it yourself!`,
  mouth:     (n) => `Hi! I'm ${n}. These mouth exercises will strengthen your speech muscles. Follow along with me!`,
  breathing: (n) => `Hey! I'm ${n}. Let's do some calming breathing exercises together. Follow the rhythm and breathe with me!`,
  voice:     (n) => `Hi there! I'm ${n}. This is your voice practice space. Record yourself and listen back — you're doing great!`,
};

// ── Video assets ──────────────────────────────────────────────────────────────
const AVATAR_VIDEOS: Record<AvatarType, any> = {
  kid:  require("../../assets/videos/kid.mp4"),
  lady: require("../../assets/videos/lady.mp4"),
  man:  require("../../assets/videos/man.mp4"),
};

interface AvatarIntroProps {
  /** Which exercise is being introduced */
  exerciseType: "sound" | "word" | "sentence" | "mouth" | "breathing" | "voice";
  /** Called when user taps Let's Go or intro finishes */
  onDone: () => void;
}

export default function AvatarIntro({ exerciseType, onDone }: AvatarIntroProps) {
  const avatarType  = useAvatarType();
  const avatarName  = AVATAR_NAMES[avatarType];
  const introText   = INTRO_MESSAGES[exerciseType]?.(avatarName)
    ?? `Hi! I'm ${avatarName}. Let's get started!`;

  // ── Video ─────────────────────────────────────────────────────────────────
  const player = useVideoPlayer(AVATAR_VIDEOS[avatarType], (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    player.play();
    return () => {
      try { player.pause(); } catch (_) {}
    };
  }, [player]);

  // ── Speech bubble animation ───────────────────────────────────────────────
  const bubbleAnim  = useRef(new Animated.Value(0)).current;
  const textAnim    = useRef(new Animated.Value(0)).current;
  const btnAnim     = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered entrance: bubble → text → button
    Animated.sequence([
      Animated.delay(600),
      Animated.spring(bubbleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(textAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.delay(800),
      Animated.timing(btnAnim, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
    ]).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Typing effect for speech bubble text
  const [displayedText, setDisplayedText] = useState("");
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i <= introText.length) {
        setDisplayedText(introText.slice(0, i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 28); // ~28ms per character
    return () => clearInterval(timer);
  }, [introText]);

  return (
    <View style={styles.container}>

      {/* ── Full screen avatar video ── */}
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
      />

      {/* ── Dark gradient overlay at bottom ── */}
      <View style={styles.gradient} />

      {/* ── Avatar name badge ── */}
      <View style={styles.nameBadge}>
        <Text style={styles.nameBadgeText}>{avatarName}</Text>
      </View>

      {/* ── Speech bubble ── */}
      <Animated.View
        style={[
          styles.bubble,
          {
            opacity:   bubbleAnim,
            transform: [
              { scale: bubbleAnim },
              { translateY: bubbleAnim.interpolate({
                inputRange:  [0, 1],
                outputRange: [20, 0],
              })},
            ],
          },
        ]}
      >
        {/* Bubble tail */}
        <View style={styles.bubbleTail} />
        <Animated.Text style={[styles.bubbleText, { opacity: textAnim }]}>
          {displayedText}
          {displayedText.length < introText.length && (
            <Text style={styles.cursor}>|</Text>
          )}
        </Animated.Text>
      </Animated.View>

      {/* ── Let's Go button ── */}
      <Animated.View
        style={[
          styles.btnWrap,
          {
            opacity:   btnAnim,
            transform: [{ scale: btnAnim }],
          },
        ]}
      >
        <TouchableOpacity style={styles.btn} onPress={onDone} activeOpacity={0.85}>
          <Text style={styles.btnText}>Let's Go! 🚀</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  video: {
    position: "absolute",
    top: 0,
    left: 0,
    width,
    height,
  },
  gradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.55,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  nameBadge: {
    position: "absolute",
    top: 50,
    left: 20,
    backgroundColor: "rgba(0,168,232,0.9)",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  nameBadgeText: {
    color: "white",
    fontWeight: "800",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  bubble: {
    position: "absolute",
    bottom: height * 0.22,
    left: 20,
    right: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  bubbleTail: {
    position: "absolute",
    bottom: -14,
    left: 30,
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 14,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "white",
  },
  bubbleText: {
    fontSize: 16,
    color: "#1E293B",
    lineHeight: 24,
    fontWeight: "500",
  },
  cursor: {
    color: "#00A8E8",
    fontWeight: "900",
  },
  btnWrap: {
    position: "absolute",
    bottom: 50,
    left: 40,
    right: 40,
  },
  btn: {
    backgroundColor: "#00A8E8",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    elevation: 6,
    shadowColor: "#00A8E8",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  btnText: {
    color: "white",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
});
