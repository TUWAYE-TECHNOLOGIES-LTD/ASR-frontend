import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Animated,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressDots } from '../../components/onboarding/ProgressDots';

export const USER_NAME_KEY = 'onboarding_user_name';

export default function OnboardingName() {
  const router = useRouter();
  const [name, setName] = useState('');
  const inputRef = useRef<TextInput>(null);
  const btnScale = useRef(new Animated.Value(1)).current;

  const isValid = name.trim().length >= 2;

  const handleContinue = async () => {
    if (!isValid) return;
    // Animate button press
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(btnScale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    await AsyncStorage.setItem(USER_NAME_KEY, name.trim());
    router.push('/(onboarding)/language');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.content}>
          {/* Top label */}
          <Text style={styles.topLabel}>PERSONALIZATION</Text>

          {/* Card */}
          <View style={styles.card}>
            {/* Wave icon */}
            <View style={styles.iconCircle}>
              <Text style={styles.waveEmoji}>👋</Text>
            </View>

            <Text style={styles.heading}>What's your name?</Text>
            <Text style={styles.subText}>
              We'll personalize your experience{'\n'}and therapy exercises just for you.
            </Text>

            {/* Input */}
            <TouchableOpacity
              style={styles.inputWrapper}
              activeOpacity={1}
              onPress={() => inputRef.current?.focus()}
            >
              <TextInput
                ref={inputRef}
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name..."
                placeholderTextColor="#CBD5E1"
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={handleContinue}
              />
              <Ionicons name="person-outline" size={20} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          {/* Info hint */}
          <View style={styles.hintRow}>
            <View style={styles.hintDot} />
            <Text style={styles.hintText}>
              This helps us track your unique speech milestones.
            </Text>
          </View>
        </View>

        {/* Bottom section */}
        <View style={styles.bottom}>
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[styles.btn, !isValid && styles.btnDisabled]}
              activeOpacity={isValid ? 0.85 : 1}
              onPress={handleContinue}
              disabled={!isValid}
            >
              <Text style={[styles.btnText, !isValid && styles.btnTextDisabled]}>Continue</Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isValid ? 'white' : '#94A3B8'}
              />
            </TouchableOpacity>
          </Animated.View>

          <ProgressDots total={4} current={1} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
    paddingTop: 8,
  },
  topLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.07,
        shadowRadius: 16,
      },
      android: { elevation: 4 },
    }),
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  waveEmoji: { fontSize: 36 },
  heading: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 10,
  },
  subText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: '100%',
    backgroundColor: '#FAFAFA',
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '500',
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    gap: 10,
  },
  hintDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0EA5E9',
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
  btnTextDisabled: {
    color: '#94A3B8',
  },
});
