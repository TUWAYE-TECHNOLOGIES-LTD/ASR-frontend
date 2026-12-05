import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export type CueLevel = 1 | 2 | 3 | 4;

interface CueHierarchyHeaderProps {
  cueLevel: CueLevel;
  consecutiveSuccessCount: number;
  onSelectLevel?: (level: CueLevel) => void;
}

export const CUE_LEVEL_INFO: Record<
  CueLevel,
  { label: string; sub: string; color: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }
> = {
  1: {
    label: "Level 1: Full Support",
    sub: "Full text + Phonetic model + Audio playback",
    color: "#059669", // Emerald
    icon: "help-circle-outline",
  },
  2: {
    label: "Level 2: Partial Hint",
    sub: "First letter hint + Audio model on tap",
    color: "#00A8E8", // Cyan
    icon: "text-box-search-outline",
  },
  3: {
    label: "Level 3: Minimal Support",
    sub: "Text target only — no phonetic assistance",
    color: "#D97706", // Amber
    icon: "target",
  },
  4: {
    label: "Level 4: Memory Recall",
    sub: "Independent speech production from memory",
    color: "#7C3AED", // Purple
    icon: "brain",
  },
};

export function CueHierarchyHeader({
  cueLevel,
  consecutiveSuccessCount,
  onSelectLevel,
}: CueHierarchyHeaderProps) {
  const current = CUE_LEVEL_INFO[cueLevel];

  return (
    <View style={styles.container}>
      {/* Top Header Row with Badges */}
      <View style={styles.topRow}>
        <View style={[styles.badge, { backgroundColor: current.color + "1A" }]}>
          <MaterialCommunityIcons name={current.icon} size={15} color={current.color} />
          <Text style={[styles.badgeText, { color: current.color }]} numberOfLines={1}>
            {current.label}
          </Text>
        </View>

        <View style={styles.streakPill}>
          <MaterialCommunityIcons name="star-circle-outline" size={14} color="#64748B" />
          <Text style={styles.streakText}>
            Target ≥80% • <Text style={styles.streakHighlight}>{consecutiveSuccessCount}/3</Text>
          </Text>
        </View>
      </View>

      <Text style={styles.subText}>{current.sub}</Text>

      {/* Level Selector Pills */}
      <View style={styles.levelRow}>
        {([1, 2, 3, 4] as CueLevel[]).map((lvl) => {
          const isActive = cueLevel === lvl;
          const info = CUE_LEVEL_INFO[lvl];
          return (
            <TouchableOpacity
              key={lvl}
              style={[
                styles.levelPill,
                isActive && { backgroundColor: info.color, borderColor: info.color },
              ]}
              onPress={() => onSelectLevel && onSelectLevel(lvl)}
              accessibilityLabel={`Select practice cue level ${lvl}`}
              accessibilityRole="button"
              activeOpacity={0.8}
            >
              <Text style={[styles.levelPillText, isActive && styles.levelPillTextActive]}>
                L{lvl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
    flexShrink: 1,
  },
  badgeText: { fontSize: 12, fontWeight: "800" },

  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  streakText: { fontSize: 11, fontWeight: "600", color: "#64748B" },
  streakHighlight: { fontWeight: "800", color: "#0F172A" },

  subText: { fontSize: 12, color: "#64748B", marginTop: 2, marginBottom: 4 },

  levelRow: { flexDirection: "row", gap: 8 },
  levelPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },
  levelPillText: { fontSize: 13, fontWeight: "800", color: "#64748B" },
  levelPillTextActive: { color: "#FFFFFF" },
});
