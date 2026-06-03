import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressDots } from '../../components/onboarding/ProgressDots';
import { useLang } from '../../contexts/LanguageContext';

type LangOption = 'EN' | 'LG';

export default function OnboardingLanguage() {
  const router = useRouter();
  const { setLang } = useLang();
  const [selected, setSelected] = useState<LangOption | null>(null);

  const handleContinue = () => {
    if (!selected) return;
    setLang(selected);
    router.push('/(onboarding)/walkthrough');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Back button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
        <Ionicons name="chevron-back" size={24} color="#64748B" />
      </TouchableOpacity>

      <View style={styles.content}>
        {/* Top label */}
        <Text style={styles.topLabel}>SETTINGS</Text>

        {/* Globe icon */}
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="earth" size={36} color="#0EA5E9" />
        </View>

        <Text style={styles.heading}>Choose your{'\n'}language</Text>
        <Text style={styles.subText}>
          Select the language you are most{'\n'}comfortable speaking. You can change{'\n'}this anytime in settings.
        </Text>

        {/* Language cards */}
        <View style={styles.cardsRow}>
          {/* English */}
          <TouchableOpacity
            style={[styles.langCard, selected === 'EN' && styles.langCardActive]}
            activeOpacity={0.85}
            onPress={() => setSelected('EN')}
          >
            {selected === 'EN' && (
              <View style={styles.checkmark}>
                <Ionicons name="checkmark-circle" size={20} color="#0EA5E9" />
              </View>
            )}
            <Text style={styles.flagEmoji}>🇬🇧</Text>
            <Text style={[styles.langLabel, selected === 'EN' && styles.langLabelActive]}>
              English
            </Text>
            <Text style={styles.langSub}>English</Text>
          </TouchableOpacity>

          {/* Luganda */}
          <TouchableOpacity
            style={[styles.langCard, selected === 'LG' && styles.langCardActive]}
            activeOpacity={0.85}
            onPress={() => setSelected('LG')}
          >
            {selected === 'LG' && (
              <View style={styles.checkmark}>
                <Ionicons name="checkmark-circle" size={20} color="#0EA5E9" />
              </View>
            )}
            <Text style={styles.flagEmoji}>🇺🇬</Text>
            <Text style={[styles.langLabel, selected === 'LG' && styles.langLabelActive]}>
              Luganda
            </Text>
            <Text style={styles.langSub}>Oluganda</Text>
          </TouchableOpacity>
        </View>

        {/* Info hint */}
        <View style={styles.hintRow}>
          <View style={styles.hintDot} />
          <Text style={styles.hintText}>
            Tuwaye AI supports both languages for speech{'\n'}recognition and text-to-speech translation.
          </Text>
        </View>
      </View>

      {/* Bottom section */}
      <View style={styles.bottom}>
        <TouchableOpacity
          style={[styles.btn, !selected && styles.btnDisabled]}
          activeOpacity={selected ? 0.85 : 1}
          onPress={handleContinue}
          disabled={!selected}
        >
          <Text style={[styles.btnText, !selected && styles.btnTextDisabled]}>Continue</Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={selected ? 'white' : '#94A3B8'}
          />
        </TouchableOpacity>

        <ProgressDots total={4} current={2} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  backBtn: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
    alignSelf: 'flex-start',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    paddingTop: 4,
  },
  topLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  heading: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 10,
  },
  subText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 28,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 14,
    width: '100%',
    marginBottom: 20,
  },
  langCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: { elevation: 3 },
    }),
  },
  langCardActive: {
    borderColor: '#0EA5E9',
    backgroundColor: '#F0F9FF',
  },
  checkmark: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  flagEmoji: { fontSize: 40, marginBottom: 10 },
  langLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  langLabelActive: { color: '#0EA5E9' },
  langSub: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 14,
    width: '100%',
    gap: 10,
  },
  hintDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0EA5E9',
    marginTop: 3,
    flexShrink: 0,
  },
  hintText: {
    fontSize: 13,
    color: '#0EA5E9',
    fontWeight: '600',
    flex: 1,
    lineHeight: 19,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 8,
    gap: 16,
  },
  btn: {
    backgroundColor: '#0EA5E9',
    height: 58,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    elevation: 4,
  },
  btnDisabled: {
    backgroundColor: '#E0F2FE',
    elevation: 0,
  },
  btnText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '800',
  },
  btnTextDisabled: { color: '#94A3B8' },
});
