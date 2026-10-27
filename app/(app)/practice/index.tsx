import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PaymentModal from "../../../components/payment/PaymentModal";
import { useFreemium } from "../../../hooks/useFreemium";
import type { ExerciseType } from "../../../hooks/useFreemium";

export default function PracticeHubScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const { hasFullAccess, freeExerciseType, canAccessExercise, setFreeExercise, status, trialDaysLeft } = useFreemium();
  const [blockedPaywall, setBlockedPaywall] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  const exercises = [
    {
      id: "sound",
      title: "Sound Practice",
      description: "Master individual sounds and phonemes",
      icon: "volume-high",
      color: "#3B82F6",
      bgColor: "#EFF6FF",
      route: "/(app)/practice/sound",
    },
    {
      id: "word",
      title: "Word Practice",
      description: "Build vocabulary and pronunciation",
      icon: "text",
      color: "#8B5CF6",
      bgColor: "#F5F3FF",
      route: "/(app)/practice/word",
    },
    {
      id: "sentence",
      title: "Sentence Practice",
      description: "Practice complete phrases and sentences",
      icon: "format-text",
      color: "#EC4899",
      bgColor: "#FDF2F8",
      route: "/(app)/practice/sentence",
    },
    {
      id: "breathing",
      title: "Breathing Exercise",
      description: "Calm breathing for better speech control",
      icon: "lungs",
      color: "#10B981",
      bgColor: "#F0FDF4",
      route: "/(app)/practice/breathing",
    },
    {
      id: "voice",
      title: "Voice Recording",
      description: "Record and analyze your voice",
      icon: "microphone-variant",
      color: "#F59E0B",
      bgColor: "#FFFBEB",
      route: "/(app)/practice/voice",
    },
  ];

  const handleExercisePress = async (exercise: typeof exercises[0]) => {
    const type = exercise.id as ExerciseType;

    if (hasFullAccess) {
      router.push(exercise.route as any);
      return;
    }

    // Free user: lock in first exercise choice, block subsequent ones
    if (canAccessExercise(type)) {
      if (!freeExerciseType) {
        await setFreeExercise(type);
      }
      router.push(exercise.route as any);
    } else {
      setBlockedPaywall(true);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/exercise" as any)}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Practice Hub</Text>
        <MaterialCommunityIcons
          name="information-outline"
          size={24}
          color="#94A3B8"
        />
      </View>

      {/* Trial banner */}
      {status === 'trial' && (
        <View style={styles.trialBanner}>
          <MaterialCommunityIcons name="clock-outline" size={16} color="#F59E0B" />
          <Text style={styles.trialText}>
            Free trial: <Text style={styles.trialBold}>{trialDaysLeft} day{trialDaysLeft !== 1 ? 's' : ''} left</Text> · All features unlocked
          </Text>
        </View>
      )}

      {/* Free tier notice */}
      {status === 'trial_expired' && !hasFullAccess && (
        <View style={styles.freeBanner}>
          <MaterialCommunityIcons name="lock-outline" size={16} color="#EF4444" />
          <Text style={styles.freeText}>
            Free plan: 1 exercise type per session.{' '}
            {freeExerciseType ? `Locked to: ${freeExerciseType}` : 'Choose one below.'}
          </Text>
          <TouchableOpacity onPress={() => setPaymentModalVisible(true)}>
            <Text style={styles.upgradeLink}>Upgrade</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Choose an exercise to improve your speech skills
        </Text>

        <View style={tablet && styles.cardGridTablet}>
        {exercises.map((exercise) => {
          const type = exercise.id as ExerciseType;
          const isLocked = !hasFullAccess && freeExerciseType !== null && freeExerciseType !== type;

          return (
            <TouchableOpacity
              key={exercise.id}
              style={[styles.card, tablet && styles.cardTablet, isLocked && styles.cardLocked]}
              onPress={() => handleExercisePress(exercise)}
              activeOpacity={0.7}
            >
              <View
                style={[styles.iconBox, { backgroundColor: isLocked ? '#F1F5F9' : exercise.bgColor }]}
              >
                <MaterialCommunityIcons
                  name={exercise.icon as any}
                  size={32}
                  color={isLocked ? '#CBD5E1' : exercise.color}
                />
              </View>
              <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, isLocked && styles.cardTitleLocked]}>{exercise.title}</Text>
                <Text style={styles.cardDescription}>{exercise.description}</Text>
              </View>
              {isLocked ? (
                <MaterialCommunityIcons name="lock" size={22} color="#CBD5E1" />
              ) : (
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={24}
                  color="#CBD5E1"
                />
              )}
            </TouchableOpacity>
          );
        })}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Blocked exercise paywall modal */}
      <Modal visible={blockedPaywall} transparent animationType="slide" onRequestClose={() => setBlockedPaywall(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setBlockedPaywall(false)}>
          <Pressable style={styles.modalSheet}>
            <MaterialCommunityIcons name="crown" size={48} color="#F59E0B" style={{ alignSelf: 'center', marginBottom: 12 }} />
            <Text style={styles.modalTitle}>Unlock All Exercises</Text>
            <Text style={styles.modalBody}>
              Free users can only access one exercise type per session. Upgrade to practice sound, words, sentences, breathing, and voice freely.
            </Text>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => { setBlockedPaywall(false); setPaymentModalVisible(true); }}
            >
              <Text style={styles.modalBtnText}>Unlock Premium</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setBlockedPaywall(false)} style={{ marginTop: 12 }}>
              <Text style={styles.modalCancel}>Maybe later</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <PaymentModal
        visible={paymentModalVisible}
        onClose={() => setPaymentModalVisible(false)}
        onSuccess={() => setPaymentModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
  },
  trialBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  trialText: { flex: 1, fontSize: 12, color: '#92400E' },
  trialBold: { fontWeight: '800' },
  freeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FCA5A5',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  freeText: { flex: 1, fontSize: 12, color: '#991B1B' },
  upgradeLink: { fontSize: 12, fontWeight: '800', color: '#EF4444' },
  scrollContent: {
    padding: 20,
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
  },
  cardGridTablet: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 25,
    lineHeight: 22,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardTablet: { width: '48%', marginBottom: 0 },
  cardLocked: {
    opacity: 0.55,
    backgroundColor: '#F8FAFC',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  cardTitleLocked: { color: '#94A3B8' },
  cardDescription: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },
  // Paywall modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: 'white',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: 40,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center', marginBottom: 10 },
  modalBody: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  modalBtn: {
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalBtnText: { color: 'white', fontWeight: '800', fontSize: 16 },
  modalCancel: { color: '#94A3B8', fontSize: 14, textAlign: 'center' },
});
