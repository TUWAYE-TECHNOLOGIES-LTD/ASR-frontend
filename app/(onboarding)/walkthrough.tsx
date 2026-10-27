import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Animated,
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
    ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressDots } from '../../components/onboarding/ProgressDots';

export const ONBOARDING_COMPLETE_KEY = 'onboarding_complete';

type Slide = {
  id: string;
  icon: string;
  iconLib: 'ionicons' | 'mci';
  iconColor: string;
  iconBg: string;
  bgColor: string;
  title: string;
  description: string;
  mockupLines: string[];
  accentColor: string;
};

const SLIDES: Slide[] = [
  {
    id: 'talk',
    icon: 'mic',
    iconLib: 'ionicons',
    iconColor: '#3DC896',
    iconBg: '#E8FDF5',
    bgColor: '#F0FDF8',
    title: "Speak. We Listen.",
    description:
      "Tap the mic and speak freely. Tuwaye AI transcribes your words in real-time so you can communicate clearly — in English or Luganda.",
    mockupLines: ['Let\'s Talk', '"I would like some water"', 'Transcribing...'],
    accentColor: '#3DC896',
  },
  {
    id: 'therapy',
    icon: 'medical-bag',
    iconLib: 'mci',
    iconColor: '#00A8E8',
    iconBg: '#E0F4FD',
    bgColor: '#F0F9FF',
    title: "Practice Makes Perfect.",
    description:
      "Work through sounds, words, and full sentences. Get instant feedback on your pronunciation and track what needs more work.",
    mockupLines: ['Practice', '"Hello"', 'Pronunciation  85%'],
    accentColor: '#00A8E8',
  },
  {
    id: 'dashboard',
    icon: 'chart-line',
    iconLib: 'mci',
    iconColor: '#F97316',
    iconBg: '#FEF3E0',
    bgColor: '#FFFBF0',
    title: "Watch Yourself Grow.",
    description:
      "See your scores, streaks, and weak sounds after every session. Your progress is tracked automatically so you always know how far you've come.",
    mockupLines: ['My Progress', '🔥 5 Day Streak', 'Pronunciation  78%'],
    accentColor: '#F97316',
  },
];

function SlideItem({ slide, onGetStarted, isLast, width }: { slide: Slide; onGetStarted: () => void; isLast: boolean; width: number }) {
  const IconComponent =
    slide.iconLib === 'ionicons' ? (
      <Ionicons name={slide.icon as any} size={40} color={slide.iconColor} />
    ) : (
      <MaterialCommunityIcons name={slide.icon as any} size={40} color={slide.iconColor} />
    );

  return (
    <View style={[styles.slide, { width, backgroundColor: slide.bgColor }]}>
      <View style={styles.slideContent}>
        {/* Icon */}
        <View style={[styles.iconCircle, { backgroundColor: slide.iconBg }]}>
          {IconComponent}
        </View>

        {/* Phone mockup */}
        <View style={styles.mockup}>
          <View style={styles.mockupHeader}>
            <View style={styles.mockupDot} />
            <View style={styles.mockupDot} />
            <View style={styles.mockupDot} />
          </View>
          <Text style={styles.mockupTitle}>{slide.mockupLines[0]}</Text>
          <View style={styles.mockupDivider} />
          <Text style={styles.mockupBody}>{slide.mockupLines[1]}</Text>
          <View style={[styles.mockupBar, { backgroundColor: slide.iconBg }]}>
            <Text style={[styles.mockupBarText, { color: slide.iconColor }]}>
              {slide.mockupLines[2]}
            </Text>
          </View>
        </View>

        {/* Text */}
        <Text style={styles.slideTitle}>{slide.title}</Text>
        <Text style={styles.slideDesc}>{slide.description}</Text>

        {/* Get Started on last slide */}
        {isLast && (
          <TouchableOpacity
            style={[styles.getStartedBtn, { backgroundColor: slide.accentColor }]}
            activeOpacity={0.85}
            onPress={onGetStarted}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function OnboardingWalkthrough() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [currentSlide, setCurrentSlide] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleViewableChange = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0) {
        setCurrentSlide(viewableItems[0].index ?? 0);
      }
    }
  ).current;

  const handleGetStarted = async () => {
    await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, 'true');
    router.replace('/(auth)/signup');
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, 'true');
    router.replace('/(auth)/signup');
  };

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentSlide + 1, animated: true });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>
        <Text style={styles.headerLabel}>FEATURE TOUR</Text>
        {currentSlide < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      {/* Slides */}
      <FlatList
        key={width}
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        initialScrollIndex={currentSlide}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={handleViewableChange}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        renderItem={({ item, index }) => (
          <SlideItem
            slide={item}
            onGetStarted={handleGetStarted}
            isLast={index === SLIDES.length - 1}
            width={width}
          />
        )}
      />

      {/* Bottom nav */}
      <View style={styles.bottom}>
        {/* Slide dots (within the walkthrough) */}
        <View style={styles.slideDots}>
          {SLIDES.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.slideDot,
                i === currentSlide
                  ? { backgroundColor: SLIDES[currentSlide].accentColor, width: 20 }
                  : { backgroundColor: '#E2E8F0', width: 8 },
              ]}
            />
          ))}
        </View>

        {/* Next button — hidden on last slide */}
        {currentSlide < SLIDES.length - 1 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: SLIDES[currentSlide].accentColor }]}
            activeOpacity={0.85}
            onPress={handleNext}
          >
            <Text style={styles.nextBtnText}>Next</Text>
            <Ionicons name="chevron-forward" size={20} color="white" />
          </TouchableOpacity>
        )}

        {/* Main onboarding progress dots */}
        <ProgressDots total={4} current={3} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  backBtn: { padding: 4 },
  headerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1.5,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    padding: 4,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  slideContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 620,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  mockup: {
    width: '80%',
    maxWidth: 380,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.07,
        shadowRadius: 12,
      },
      android: { elevation: 3 },
    }),
  },
  mockupHeader: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 8,
  },
  mockupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  mockupTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  mockupDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 8,
  },
  mockupBody: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  mockupBar: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mockupBarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  slideTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 33,
  },
  slideDesc: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  getStartedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 18,
    width: '100%',
    elevation: 4,
  },
  getStartedText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '800',
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 8,
    gap: 12,
    alignItems: 'center',
  },
  slideDots: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  slideDot: {
    height: 8,
    borderRadius: 4,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    height: 54,
    borderRadius: 18,
    elevation: 4,
  },
  nextBtnText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '800',
  },
});
