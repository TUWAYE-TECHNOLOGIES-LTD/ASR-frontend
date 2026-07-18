import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

// ── Talking videos ────────────────────────────────────────────────────────────
const AVATAR_VIDEOS = {
  kid:  require("../../assets/videos/kid.mp4"),
  lady: require("../../assets/videos/lady.mp4"),
  man:  require("../../assets/videos/man.mp4"),
} as const;

export type AvatarType = "kid" | "lady" | "man";

export type AvatarState =
  | "idle"
  | "talking"
  | "listening"
  | "excellent"
  | "good"
  | "tryagain"
  | "processing";

const STATE_COLORS: Record<AvatarState, string> = {
  idle:       "#00A8E8",
  talking:    "#3DC896",
  listening:  "#EF4444",
  excellent:  "#F59E0B",
  good:       "#10B981",
  tryagain:   "#8B5CF6",
  processing: "#64748B",
};

const STATE_LABELS: Record<AvatarState, string> = {
  idle:       "Ready",
  talking:    "Listen carefully...",
  listening:  "I'm listening...",
  excellent:  "Excellent! 🌟",
  good:       "Good job! Keep going 👍",
  tryagain:   "Try again 💪",
  processing: "Analysing...",
};

// Expression emoji overlaid on image for result states
const STATE_EMOJI: Record<AvatarState, string | null> = {
  idle:       null,
  talking:    null,
  listening:  null,
  excellent:  "😄",
  good:       "🙂",
  tryagain:   "😔",
  processing: null,
};

export interface SpeakingAvatarProps {
  avatarType?: AvatarType;
  state?: AvatarState;
  label?: string | null;
  size?: number;
  /** When true, renders as a wide rectangle instead of a circle */
  rectangular?: boolean;
  style?: ViewStyle;
  showLabel?: boolean;
}

export default function SpeakingAvatar({
  avatarType  = "lady",
  state       = "idle",
  label,
  size        = 150,
  rectangular = false,
  style,
  showLabel   = true,
}: SpeakingAvatarProps) {
  const accent    = STATE_COLORS[state];
  const isTalking = state === "talking";

  // Rectangular dimensions — full width, tall
  const rectWidth  = Dimensions.get("window").width;
  const rectHeight = Math.round(rectWidth * 0.75);
  const borderRad  = rectangular ? 24 : size / 2;

  // ── Video player (always mounted, play/pause based on state) ──────────────
  const player = useVideoPlayer(AVATAR_VIDEOS[avatarType], (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    if (isTalking) {
      try { player.play(); } catch (_) {}
    } else {
      try {
        player.pause();
        player.seekBy(-9999);
      } catch (_) {}
    }
  }, [isTalking, player]);

  useEffect(() => {
    try {
      player.replace(AVATAR_VIDEOS[avatarType]);
      if (!isTalking) player.pause();
    } catch (_) {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatarType]);

  // ── Animations ────────────────────────────────────────────────────────────
  const bobAnim    = useRef(new Animated.Value(0)).current;
  const scaleAnim  = useRef(new Animated.Value(1)).current;
  const ringAnim   = useRef(new Animated.Value(1)).current;
  const starAnim   = useRef(new Animated.Value(0)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    [bobAnim, scaleAnim, ringAnim, starAnim, overlayAnim]
      .forEach(a => a.stopAnimation());

    switch (state) {
      case "idle":
        Animated.loop(
          Animated.sequence([
            Animated.timing(bobAnim, { toValue: -5, duration: 950,
              easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(bobAnim, { toValue: 0,  duration: 950,
              easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ])
        ).start();
        break;

      case "talking":
        // Gentle sway while video plays
        Animated.loop(
          Animated.sequence([
            Animated.timing(bobAnim, { toValue: -2, duration: 300, useNativeDriver: true }),
            Animated.timing(bobAnim, { toValue:  2, duration: 300, useNativeDriver: true }),
          ])
        ).start();
        Animated.loop(
          Animated.sequence([
            Animated.timing(ringAnim, { toValue: 1.12, duration: 280, useNativeDriver: true }),
            Animated.timing(ringAnim, { toValue: 1.00, duration: 280, useNativeDriver: true }),
          ])
        ).start();
        break;

      case "listening":
        Animated.loop(
          Animated.sequence([
            Animated.timing(ringAnim, { toValue: 1.22, duration: 700,
              easing: Easing.out(Easing.ease), useNativeDriver: true }),
            Animated.timing(ringAnim, { toValue: 1.00, duration: 700,
              easing: Easing.in(Easing.ease), useNativeDriver: true }),
          ])
        ).start();
        Animated.timing(bobAnim, { toValue: -6, duration: 400, useNativeDriver: true }).start();
        break;

      case "excellent":
        Animated.sequence([
          Animated.spring(scaleAnim, { toValue: 1.2, friction: 3, useNativeDriver: true }),
          Animated.spring(scaleAnim, { toValue: 1.0, friction: 4, useNativeDriver: true }),
        ]).start();
        Animated.loop(
          Animated.sequence([
            Animated.timing(bobAnim, { toValue: -12, duration: 260, useNativeDriver: true }),
            Animated.timing(bobAnim, { toValue:   0, duration: 260, useNativeDriver: true }),
          ]),
          { iterations: 4 }
        ).start();
        Animated.sequence([
          Animated.timing(starAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.delay(2000),
          Animated.timing(starAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        ]).start();
        Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        break;

      case "good":
        Animated.loop(
          Animated.sequence([
            Animated.timing(bobAnim, { toValue: -4, duration: 450, useNativeDriver: true }),
            Animated.timing(bobAnim, { toValue:  0, duration: 450, useNativeDriver: true }),
          ]),
          { iterations: 3 }
        ).start();
        Animated.loop(
          Animated.sequence([
            Animated.timing(ringAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
            Animated.timing(ringAnim, { toValue: 1.00, duration: 600, useNativeDriver: true }),
          ]),
          { iterations: 3 }
        ).start();
        Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        break;

      case "tryagain":
        Animated.sequence([
          Animated.timing(bobAnim, { toValue: -10, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:  10, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:  -8, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:   8, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:  -5, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:   5, duration: 65, useNativeDriver: true }),
          Animated.timing(bobAnim, { toValue:   0, duration: 65, useNativeDriver: true }),
        ]).start();
        Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        break;

      case "processing":
        Animated.loop(
          Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 1.04, duration: 700,
              easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 0.97, duration: 700,
              easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          ])
        ).start();
        Animated.loop(
          Animated.sequence([
            Animated.timing(ringAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
            Animated.timing(ringAnim, { toValue: 1.00, duration: 800, useNativeDriver: true }),
          ])
        ).start();
        break;
    }

    if (!["excellent", "good", "tryagain"].includes(state)) {
      overlayAnim.setValue(0);
    }

    return () => {
      [bobAnim, scaleAnim, ringAnim, starAnim, overlayAnim]
        .forEach(a => a.stopAnimation());
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const isSideMotion = state === "talking" || state === "tryagain";
  const transform    = isSideMotion
    ? [{ translateX: bobAnim }, { scale: scaleAnim }]
    : [{ translateY: bobAnim }, { scale: scaleAnim }];

  const displayLabel = label === null ? null : label ?? STATE_LABELS[state];
  const emoji        = STATE_EMOJI[state];

  return (
    <View style={[styles.wrapper, style]}>

      {/* Stars for excellent */}
      {state === "excellent" && (
        <Animated.View style={[styles.starsRow, { opacity: starAnim }]} pointerEvents="none">
          {["⭐", "✨", "🌟"].map((s, i) => (
            <Animated.Text
              key={i}
              style={[styles.starText, {
                transform: [
                  { translateX: (i - 1) * size * 0.55 },
                  { translateY: -size * 0.55 },
                ],
              }]}
            >
              {s}
            </Animated.Text>
          ))}
        </Animated.View>
      )}

      {/* Pulse ring — only for circular mode */}
      {!rectangular && (
        <Animated.View
          style={[styles.pulseRing, {
            width:        size + 22,
            height:       size + 22,
            borderRadius: (size + 22) / 2,
            borderColor:  accent,
            transform:    [{ scale: ringAnim }],
            opacity:      state === "idle" ? 0.22 : 0.55,
          }]}
        />
      )}

      {/* Outer border — only for circular mode */}
      {!rectangular && (
        <View style={[styles.outerRing, {
          width:        size + 10,
          height:       size + 10,
          borderRadius: (size + 10) / 2,
          borderColor:  accent,
        }]} />
      )}

      {/* Avatar — circle or rectangle */}
      <Animated.View
        style={[
          rectangular ? styles.rectContainer : styles.circle,
          rectangular ? {
            width:           rectWidth,
            height:          rectHeight,
            borderRadius:    borderRad,
            borderColor:     accent,
          } : {
            width:        size,
            height:       size,
            borderRadius: borderRad,
            borderColor:  accent,
          },
          { transform },
        ]}
      >
        {/* Video — always visible, plays when talking, paused on first frame otherwise */}
        <VideoView
          player={player}
          style={styles.fill}
          contentFit="cover"
          nativeControls={false}
        />

        {/* Expression emoji overlay for result states */}
        {emoji && (
          <Animated.View style={[styles.emojiOverlay, { opacity: overlayAnim }]}>
            <Text style={{ fontSize: size * 0.28 }}>{emoji}</Text>
          </Animated.View>
        )}
      </Animated.View>

      {/* Sound wave bars — rectangular mode shows them inside, circular below */}
      {isTalking && !rectangular && (
        <View style={styles.waveRow}>
          {[0.35, 0.65, 1, 0.65, 0.35].map((h, i) => (
            <View key={i} style={[styles.waveBar, {
              height: 22 * h,
              backgroundColor: accent,
            }]} />
          ))}
        </View>
      )}

      {/* Processing dots */}
      {state === "processing" && !rectangular && (
        <View style={styles.waveRow}>
          {["·", "·", "·"].map((d, i) => (
            <Text key={i} style={[styles.dot, { color: accent }]}>{d}</Text>
          ))}
        </View>
      )}

      {/* Label badge */}
      {showLabel && displayLabel !== null && (
        <View style={[styles.badge, { backgroundColor: accent }]}>
          <Text style={styles.badgeText}>{displayLabel}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  starsRow: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  starText: {
    position: "absolute",
    fontSize: 22,
  },
  pulseRing: {
    position: "absolute",
    borderWidth: 2,
  },
  outerRing: {
    position: "absolute",
    borderWidth: 2.5,
    opacity: 0.5,
  },
  circle: {
    overflow: "hidden",
    borderWidth: 3,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  rectContainer: {
    overflow: "hidden",
    borderWidth: 0,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  fill: {
    width: "100%",
    height: "100%",
  },
  emojiOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingBottom: 6,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  waveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
  },
  waveBar: {
    width: 4,
    borderRadius: 2,
  },
  dot: {
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 20,
  },
  badge: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
    elevation: 2,
  },
  badgeText: {
    color: "white",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
