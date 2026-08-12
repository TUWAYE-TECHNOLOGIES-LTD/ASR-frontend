import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressDots } from '../../components/onboarding/ProgressDots';
import { useLang, Lang } from '../../contexts/LanguageContext';

type LangOption = {
  code: Lang;
  label: string;
  nativeName: string;
  flag: string;
  region: string;
  betaBadge?: boolean;
};

const LANG_OPTIONS: LangOption[] = [
  {
    code: 'EN',
    label: 'English',
    nativeName: 'English',
    flag: '🇺🇬',
    region: 'Uganda / East Africa',
  },
  {
    code: 'LG',
    label: 'Luganda',
    nativeName: 'Oluganda',
    flag: '🇺🇬',
    region: 'Central Uganda',
  },
  {
    code: 'SW',
    label: 'Kiswahili',
    nativeName: 'Kiswahili',
    flag: '🇰🇪',
    region: 'East Africa',
    betaBadge: true,
  },
];

export default function OnboardingLanguage() {
  const router = useRouter();
  const { setLang } = useLang();
  const [selected, setSelected] = useState<Lang | null>(null);

  const handleContinue = () => {
    if (!selected) return;
    setLang(selected);
    router.push('/(onboarding)/walkthrough');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Back */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => router.back()}
        activeOpacity={0.7}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Ionicons name="chevron-back" size={24} color="#64748B" />
      </TouchableOpacity>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <Text style={styles.topLabel}>LANGUAGE</Text>

        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="earth" size={36} color="#0EA5E9" />
        </View>

        <Text style={styles.heading}>Choose your{'\n'}language</Text>
        <Text style={styles.subText}>
          Select the language you speak most naturally.{'\n'}
          You can change this anytime in settings.
        </Text>

        {/* Language cards — vertical stack so 3 fit cleanly */}
        <View style={styles.cardsList}>
          {LANG_OPTIONS.map((opt) => {
            const isActive = selected === opt.code;
            return (
              <TouchableOpacity
                key={opt.code}
                style={[styles.langCard, isActive && styles.langCardActive]}
                activeOpacity={0.85}
                onPress={() => setSelected(opt.code)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isActive }}
                accessibilityLabel={`${opt.label} — ${opt.region}`}
              >
                {/* Left — flag + text */}
                <View style={styles.cardLeft}>
                  <Text style={styles.flagEmoji}>{opt.flag}</Text>
                  <View style={styles.cardTextBlock}>
                    <View style={styles.cardTitleRow}>
                      <Text
                        style={[
                          styles.langLabel,
                          isActive && styles.langLabelActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      {opt.betaBadge && (
                        <View style={styles.betaBadge}>
                          <Text style={styles.betaText}>BETA</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.langSub}>{opt.nativeName}</Text>
                    <Text style={styles.langRegion}>{opt.region}</Text>
                  </View>
                </View>

                {/* Right — selection indicator */}
                <View
                  style={[
                    styles.radioOuter,
                    isActive && styles.radioOuterActive,
                  ]}
                >
                  {isActive && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Info hint */}
        <View style={styles.hintRow}>
          <View style={styles.hintDot} />
          <Text style={styles.hintText}>
            Tuwaye AI supports speech recognition and text-to-speech
            in all three languages. Kiswahili support is in beta — accuracy
            will improve as our model is fine-tuned for speech impairment.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottom}>
        <TouchableOpacity
          style={[styles.btn, !selected && styles.btnDisabled]}
          activeOpacity={selected ? 0.85 : 1}
          onPress={handleContinue}
          disabled={!selected}
          accessibilityRole="button"
          accessibilityState={{ disabled: !selected }}
          accessibilityLabel="Continue to next step"
        >
          <Text style={[styles.btnText, !selected && styles.btnTextDisabled]}>
            Continue
          </Text>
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
    paddingHorizontal: 24,
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 16,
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
    marginBottom: 24,
  },
  cardsList: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  langCardActive: {
    borderColor: '#0EA5E9',
    backgroundColor: '#F0F9FF',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 14,
  },
  flagEmoji: {
    fontSize: 36,
    lineHeight: 40,
  },
  cardTextBlock: {
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  langLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  langLabelActive: {
    color: '#0EA5E9',
  },
  betaBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  betaText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.5,
  },
  langSub: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 1,
  },
  langRegion: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginLeft: 12,
  },
  radioOuterActive: {
    borderColor: '#0EA5E9',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0EA5E9',
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
    width: '100%',
    gap: 10,
  },
  hintDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0EA5E9',
    marginTop: 4,
    flexShrink: 0,
  },
  hintText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 8,
    paddingTop: 12,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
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
