import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useState } from "react";
import { useFocusEffect } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useLang } from "../../contexts/LanguageContext";
import { speakText, stopSpeech } from '../../utils/tts';

export type AACSymbol = {
  id: string;
  category: string;
  labelEn: string;
  labelLug: string;
  labelSw: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
};

export const AAC_CATEGORIES = [
  { id: "needs", label: "Needs", icon: "hand-heart" },
  { id: "feelings", label: "Feelings", icon: "emoticon-happy-outline" },
  { id: "food", label: "Food & Drink", icon: "silverware-fork-knife" },
  { id: "people", label: "People", icon: "account-group" },
  { id: "places", label: "Places", icon: "map-marker" },
  { id: "actions", label: "Actions", icon: "run" },
  { id: "emergency", label: "Emergency", icon: "alert-circle" },
] as const;

export const AAC_SYMBOLS: AACSymbol[] = [
  // Needs
  { id: "water", category: "needs", labelEn: "Water", labelLug: "Amaazi", labelSw: "Maji", icon: "cup-water", color: "#0284C7" },
  { id: "help", category: "needs", labelEn: "Help Me", labelLug: "Nnyamba", labelSw: "Nisaidie", icon: "hand-wave", color: "#EF4444" },
  { id: "rest", category: "needs", labelEn: "I Need Rest", labelLug: "Netaaga okuwummulamu", labelSw: "Nahitaji kupumzika", icon: "bed", color: "#8B5CF6" },
  { id: "toilet", category: "needs", labelEn: "Bathroom", labelLug: "Kyakabuyonjo", labelSw: "Choo", icon: "toilet", color: "#059669" },
  { id: "medicine", category: "needs", labelEn: "Medicine", labelLug: "Eddagala", labelSw: "Dawa", icon: "pill", color: "#D97706" },

  // Feelings
  { id: "happy", category: "feelings", labelEn: "Happy", labelLug: "Nsanyuse", labelSw: "Nina furaha", icon: "emoticon-happy", color: "#10B981" },
  { id: "sad", category: "feelings", labelEn: "Sad", labelLug: "Nyiwadde", labelSw: "Nina huzuni", icon: "emoticon-sad", color: "#3B82F6" },
  { id: "pain", category: "feelings", labelEn: "In Pain", labelLug: "Nnumirizwa", labelSw: "Nina maumivu", icon: "hospital-building", color: "#EF4444" },
  { id: "tired", category: "feelings", labelEn: "Tired", labelLug: "Nkooye", labelSw: "Nimechoka", icon: "sleep", color: "#6B7280" },
  { id: "scared", category: "feelings", labelEn: "Anxious", labelLug: "Ntya", labelSw: "Nina wasiwasi", icon: "emoticon-neutral", color: "#F59E0B" },

  // Food
  { id: "food_eat", category: "food", labelEn: "Hungry", labelLug: "Enjala ennuma", labelSw: "Nina njaa", icon: "food", color: "#D97706" },
  { id: "tea", category: "food", labelEn: "Tea / Coffee", labelLug: "Eyaayi / Omuwawu", labelSw: "Chai / Kahawa", icon: "coffee", color: "#B45309" },
  { id: "fruit", category: "food", labelEn: "Fruit", labelLug: "Ebibala", labelSw: "Matunda", icon: "apple", color: "#10B981" },
  { id: "rice", category: "food", labelEn: "Meal", labelLug: "Emmere", labelSw: "Chakula", icon: "rice", color: "#CA8A04" },

  // People
  { id: "doctor", category: "people", labelEn: "Doctor", labelLug: "Musawo", labelSw: "Daktari", icon: "doctor", color: "#0284C7" },
  { id: "family", category: "people", labelEn: "Family", labelLug: "Amaka", labelSw: "Familia", icon: "account-child-circle", color: "#8B5CF6" },
  { id: "therapist", category: "people", labelEn: "Therapist", labelLug: "Omusomesa w'olulimi", labelSw: "Mtabibu wa lugha", icon: "account-tie", color: "#059669" },
  { id: "friend", category: "people", labelEn: "Friend", labelLug: "Munywani", labelSw: "Rafiki", icon: "account-heart", color: "#EC4899" },

  // Places
  { id: "home", category: "places", labelEn: "Home", labelLug: "Eka", labelSw: "Nyumbani", icon: "home", color: "#10B981" },
  { id: "hospital", category: "places", labelEn: "Clinic", labelLug: "Edwaliro", labelSw: "Zahanati", icon: "hospital", color: "#EF4444" },
  { id: "outside", category: "places", labelEn: "Outside", labelLug: "Ebweru", labelSw: "Nje", icon: "tree", color: "#059669" },

  // Actions
  { id: "speak", category: "actions", labelEn: "I Want to Speak", labelLug: "Njagala kwogera", labelSw: "Nataka kuongea", icon: "bullhorn", color: "#00A8E8" },
  { id: "listen", category: "actions", labelEn: "Please Listen", labelLug: "Wuliriza", labelSw: "Tafadhali sikiliza", icon: "ear-hearing", color: "#8B5CF6" },
  { id: "stop", category: "actions", labelEn: "Stop", labelLug: "Yimirira", labelSw: "Acha", icon: "hand-front-right", color: "#EF4444" },
  { id: "repeat", category: "actions", labelEn: "Repeat", labelLug: "Ddamu", labelSw: "Rudia", icon: "repeat", color: "#F59E0B" },

  // Emergency
  { id: "sos", category: "emergency", labelEn: "EMERGENCY!", labelLug: "OBULABE!", labelSw: "DHARURA!", icon: "alert", color: "#DC2626" },
  { id: "call_family", category: "emergency", labelEn: "Call My Family", labelLug: "Kuba ab'eka", labelSw: "Piga familia yangu", icon: "phone-alert", color: "#B91C1C" },
];

interface SymbolBoardProps {
  onComposeMessage: (phraseText: string) => void;
  onSavePhrase?: (phraseText: string) => void;
}

export function SymbolBoard({ onComposeMessage, onSavePhrase }: SymbolBoardProps) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const { lang } = useLang();
  const [activeCategory, setActiveCategory] = useState<string>("needs");
  const [composedItems, setComposedItems] = useState<AACSymbol[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => () => stopSpeech(),[]));

  const getLabel = (item: AACSymbol) => {
    if (lang === "LG") return item.labelLug;
    if (lang === "SW") return item.labelSw;
    return item.labelEn;
  };

  const fullText = composedItems.map(getLabel).join(" ");

  const handleSelectSymbol = (item: AACSymbol) => {
    const updated = [...composedItems, item];
    setComposedItems(updated);
    onComposeMessage(updated.map(getLabel).join(" "));
  };

  const handleBackspace = () => {
    const updated = composedItems.slice(0, -1);
    setComposedItems(updated);
    onComposeMessage(updated.map(getLabel).join(" "));
  };

  const handleClear = () => {
    setComposedItems([]);
    onComposeMessage("");
  };

  const handleSpeak = async () => {
    if (!fullText) return;
    setIsSpeaking(true);
    setSpeechError(null);
    try {
      const backendLang = lang === "LG" ? "lug" : lang === "SW" ? "sw" : "en";
      await speakText(fullText, backendLang,{ onDone:() => setIsSpeaking(false),onError:error => setSpeechError(error.message) });
    } catch {
      setSpeechError('Audio could not play. Please retry.');
      setIsSpeaking(false);
    }
  };

  const filteredSymbols = AAC_SYMBOLS.filter((s) => s.category === activeCategory);

  return (
    <View style={styles.container}>
      {!!speechError && <Text accessibilityRole="alert">{speechError}</Text>}
      {/* Output Bar */}
      <View style={styles.outputBar}>
        <ScrollView horizontal style={styles.outputScroll} contentContainerStyle={styles.outputContent}>
          {composedItems.length === 0 ? (
            <Text style={styles.placeholderText}>Tap symbols below to compose your message...</Text>
          ) : (
            composedItems.map((item, idx) => (
              <View key={`${item.id}-${idx}`} style={[styles.outputChip, { backgroundColor: item.color + "1F" }]}>
                <MaterialCommunityIcons name={item.icon} size={18} color={item.color} />
                <Text style={[styles.outputChipText, { color: item.color }]}>{getLabel(item)}</Text>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.outputActions}>
          {composedItems.length > 0 && (
            <>
              <TouchableOpacity
                style={styles.actionIconButton}
                onPress={handleBackspace}
                accessibilityLabel="Backspace last symbol"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="backspace-outline" size={20} color="#64748B" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionIconButton}
                onPress={handleClear}
                accessibilityLabel="Clear all symbols"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="close-circle-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            </>
          )}

          {composedItems.length > 0 && (
            <TouchableOpacity
              style={styles.speakButton}
              onPress={handleSpeak}
              disabled={isSpeaking}
              accessibilityLabel="Speak composed message with text to speech"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="volume-high" size={20} color="#FFFFFF" />
              <Text style={styles.speakButtonText}>Speak</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryBar} contentContainerStyle={styles.categoryContent}>
        {AAC_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryTab, isActive && styles.categoryTabActive]}
              onPress={() => setActiveCategory(cat.id)}
              accessibilityLabel={`Category ${cat.label}`}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons
                name={cat.icon as any}
                size={18}
                color={isActive ? "#FFFFFF" : "#64748B"}
              />
              <Text style={[styles.categoryTabText, isActive && styles.categoryTabTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Symbol Grid */}
      <ScrollView contentContainerStyle={styles.gridContent} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {filteredSymbols.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.symbolCard, tablet && styles.tabletSymbolCard, { borderColor: item.color + "40" }]}
              onPress={() => handleSelectSymbol(item)}
              activeOpacity={0.7}
              accessibilityLabel={`Symbol ${getLabel(item)}`}
              accessibilityRole="button"
            >
              <View style={[styles.iconContainer, { backgroundColor: item.color + "15" }]}>
                <MaterialCommunityIcons name={item.icon} size={28} color={item.color} />
              </View>
              <Text style={styles.symbolLabel} numberOfLines={2}>
                {getLabel(item)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F8FAFC",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 10,
    marginVertical: 10,
    maxHeight: 460,
  },
  outputBar: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  outputScroll: { maxHeight: 50 },
  outputContent: { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 10 },
  placeholderText: { color: "#94A3B8", fontSize: 13, fontStyle: "italic" },
  outputChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    gap: 6,
  },
  outputChipText: { fontSize: 13, fontWeight: "700" },
  outputActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 8,
    gap: 8,
  },
  actionIconButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  speakButton: {
    backgroundColor: "#00A8E8",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 6,
  },
  speakButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  categoryBar: { marginBottom: 10 },
  categoryContent: { gap: 8, paddingHorizontal: 2 },
  categoryTab: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },
  categoryTabActive: {
    backgroundColor: "#00A8E8",
    borderColor: "#00A8E8",
  },
  categoryTabText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  categoryTabTextActive: { color: "#FFFFFF", fontWeight: "700" },

  gridContent: { paddingBottom: 10 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "flex-start",
  },
  symbolCard: {
    width: "31.3%",
    minHeight: 88,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  tabletSymbolCard: { width: '23%' },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  symbolLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
    lineHeight: 14,
  },
});
