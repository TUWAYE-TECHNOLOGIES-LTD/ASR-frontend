import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useSegments } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, type TranslationKey } from '../../../../contexts/LanguageContext';
import { LanguageDropdownModal } from '../../../../components/LanguageDropdownModal';
import { accountStorage, serializeAccount } from '../../../../services/account-storage';
import { Action, ui } from './LearningUI';

type Route = 'home' | 'learning-today' | 'settings';
type Anchor = 'language' | 'notifications' | 'settings' | 'guided' | 'today-guided' |
  'home-tab' | 'practice-tab' | 'speak-tab' | 'progress-tab' | 'therapy-tab' |
  'preferences' | 'replay' | 'logout' | 'next' | 'save' | 'history';
type Topic = Exclude<Anchor, 'today-guided'> | 'play-tab' | 'guided-entry';
type Step = { anchor: Anchor; topic: Topic; route?: Route };
type Rect = { x: number; y: number; width: number; height: number };

const adultSteps: Step[] = [
  { anchor: 'home-tab', topic: 'home-tab', route: 'home' },
  { anchor: 'language', topic: 'language', route: 'home' },
  { anchor: 'notifications', topic: 'notifications', route: 'home' },
  { anchor: 'practice-tab', topic: 'practice-tab', route: 'home' },
  { anchor: 'speak-tab', topic: 'speak-tab', route: 'home' },
  { anchor: 'progress-tab', topic: 'progress-tab', route: 'home' },
  { anchor: 'therapy-tab', topic: 'therapy-tab', route: 'home' },
  { anchor: 'settings', topic: 'settings', route: 'home' },
  { anchor: 'guided', topic: 'guided-entry', route: 'home' },
  { anchor: 'today-guided', topic: 'guided', route: 'learning-today' },
  { anchor: 'preferences', topic: 'preferences', route: 'settings' },
  { anchor: 'replay', topic: 'replay', route: 'settings' },
  { anchor: 'logout', topic: 'logout', route: 'settings' },
];
const childSteps: Step[] = [
  { anchor: 'home-tab', topic: 'home-tab', route: 'learning-today' },
  { anchor: 'today-guided', topic: 'guided', route: 'learning-today' },
  { anchor: 'practice-tab', topic: 'play-tab', route: 'learning-today' },
  { anchor: 'speak-tab', topic: 'speak-tab', route: 'learning-today' },
  { anchor: 'progress-tab', topic: 'progress-tab', route: 'learning-today' },
];
const storageKey = 'spotlight-tour-v1';

type TourState = {
  available: boolean;
  index: number | null;
  local: Step | null;
  anchors: Map<Anchor, View>;
  begin: () => void;
  advance: (index: number) => void;
  finish: () => void;
  showHelp: (step: Step | null) => void;
};
const TourContext = createContext<TourState | null>(null);
function useTour() {
  const tour = useContext(TourContext);
  if (!tour) throw new Error('The tour must be inside PracticeTourProvider.');
  return tour;
}

export function PracticeTourProvider({ children }: { children: React.ReactNode }) {
  const [storage] = useState(accountStorage);
  const [anchors] = useState(() => new Map<Anchor, View>());
  const [available, setAvailable] = useState(false);
  const [index, advance] = useState<number | null>(null);
  const [local, showHelp] = useState<Step | null>(null);
  const choiceMade = useRef(false);

  useEffect(() => {
    let alive = true;
    void storage.getItem(storageKey).then(value => {
      if (alive && !choiceMade.current) setAvailable(value !== 'done');
    }).catch(() => {});
    return () => { alive = false; };
  }, [storage]);

  const finish = () => {
    choiceMade.current = true;
    setAvailable(false);
    advance(null);
    void serializeAccount(storage.owner, () => storage.setItem(storageKey, 'done')).catch(() => {});
  };

  return <TourContext.Provider value={{
    available, index, local, anchors, advance, finish, showHelp,
    begin: () => { choiceMade.current = true; showHelp(null); advance(0); },
  }}>{children}</TourContext.Provider>;
}

export function TourAnchor({ id, enabled = true, onLayout, children }: {
  id: Anchor; enabled?: boolean; onLayout?: (event: LayoutChangeEvent) => void; children: React.ReactNode;
}) {
  const { anchors } = useTour();
  const previous = useRef<View | null>(null);
  const ref = useCallback((node: View | null) => {
    if (anchors.get(id) === previous.current) anchors.delete(id);
    previous.current = node;
    if (node && enabled) anchors.set(id, node);
  }, [anchors, enabled, id]);
  return <View ref={ref} collapsable={false} onLayout={onLayout}>{children}</View>;
}

export function useGuidedEntrySpotlight() {
  return adultSteps[useTour().index ?? -1]?.anchor === 'guided';
}

export function TourHelpSettings({ onReplay }: { onReplay: () => void }) {
  const { t } = useLang();
  return <View style={ui.panel}>
    <Text accessibilityRole="header" style={ui.heading}>{t('tour_help')}</Text>
    <TourAnchor id="replay">
      <Action secondary label={t('tour_replay')} onPress={onReplay}/>
    </TourAnchor>
  </View>;
}

export function useTourReplay() {
  const { begin } = useTour();
  return begin;
}

export function useSettingsSpotlight() {
  const step = adultSteps[useTour().index ?? -1];
  return step?.route === 'settings' ? step.anchor : null;
}

export function GuidedPracticeHelp({ target }: { target: 'next' | 'save' | 'history' }) {
  const { t } = useLang();
  const { showHelp } = useTour();
  return <Pressable accessibilityRole="button" style={styles.help}
    onPress={() => showHelp({ anchor: target, topic: target })}>
    <MaterialCommunityIcons name="help-circle-outline" size={20} color="#0369A1"/>
    <Text style={styles.link}>{t('tour_page_help')}</Text>
  </Pressable>;
}

function measure(node: View): Promise<Rect> {
  return new Promise(resolve => node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height })));
}

export function TourHost({ child, ready, children }: {
  child: boolean; ready: boolean; children: React.ReactNode;
}) {
  const tour = useTour();
  const router = useRouter();
  const route = String(useSegments()[1] ?? '');
  const root = useRef<View>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [measurement, setMeasurement] = useState<{ step: Step; rect: Rect | null } | null>(null);
  const steps = child ? childSteps : adultSteps;
  const step = tour.local ?? steps[tour.index ?? -1];
  const home = child ? 'learning-today' : 'home';

  useEffect(() => {
    if (ready && tour.available && tour.index === null && !tour.local && route === home) tour.advance(0);
  }, [ready, route, home, tour]);

  useEffect(() => {
    if (!step?.route || step.route === route) return;
    router.navigate(step.route === 'home' ? '/(app)/home'
      : step.route === 'settings' ? '/(app)/settings' : '/(app)/learning-today');
  }, [route, router, step]);

  useEffect(() => {
    if (!step || (step.route && step.route !== route)) return;
    let active = true;
    let pending = false;
    const start = Date.now();
    const update = () => {
      if (pending || !root.current) return;
      const node = tour.anchors.get(step.anchor);
      const fallback = () => {
        if (active && Date.now() - start > 500) setMeasurement(previous =>
          previous?.step === step && previous.rect === null ? previous : { step, rect: null });
      };
      if (!node) { fallback(); return; }
      pending = true;
      void Promise.all([measure(root.current), measure(node)]).then(([frame, target]) => {
        if (!active) return;
        const rect = { ...target, x: target.x - frame.x, y: target.y - frame.y };
        if (!rect.width || !rect.height || rect.y < 0 || rect.y + rect.height > frame.height + 1) {
          fallback();
          return;
        }
        setMeasurement(previous => previous?.step === step && previous.rect &&
          Math.abs(previous.rect.x - rect.x) < 1 && Math.abs(previous.rect.y - rect.y) < 1 &&
          previous.rect.width === rect.width && previous.rect.height === rect.height
          ? previous : { step, rect });
      }).finally(() => { pending = false; });
    };
    update();
    const timer = setInterval(update, 120);
    return () => { active = false; clearInterval(timer); };
  }, [route, step, tour.anchors]);

  const close = tour.local ? () => tour.showHelp(null) : tour.finish;
  useEffect(() => {
    if (!step) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => listener.remove();
  }, [close, step]);

  const show = !!step && size.height > 0;
  return <View ref={root} collapsable={false} style={styles.root}
    onLayout={({ nativeEvent: { layout: { width, height } } }) => setSize({ width, height })}>
    <View style={styles.root} importantForAccessibility={show ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={show}>
      {children}
    </View>
    {show && (measurement?.step === step && (!step.route || step.route === route)
      ? <Spotlight key={step.anchor} size={size} rect={measurement.rect} step={step}
          index={tour.local ? null : tour.index} total={steps.length} onClose={close}
          onBack={tour.index && !tour.local ? () => tour.advance(tour.index! - 1) : undefined}
          onNext={() => {
            if (tour.local) return tour.showHelp(null);
            if (tour.index === steps.length - 1) return tour.finish();
            tour.advance((tour.index ?? 0) + 1);
          }}/>
      : <View style={[StyleSheet.absoluteFill, styles.overlay, styles.shade]}
          onStartShouldSetResponder={() => true} />)}
  </View>;
}

function Spotlight({ size, rect, step, index, total, onClose, onBack, onNext }: {
  size: { width: number; height: number }; rect: Rect | null; step: Step;
  index: number | null; total: number; onClose: () => void; onBack?: () => void; onNext: () => void;
}) {
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const { width, height: viewHeight } = size;
  const cardWidth = Math.min(370, width - 32);
  const topLimit = insets.top + 16, bottomLimit = viewHeight - insets.bottom - 16;
  const hole = rect ? {
    left: Math.max(0, rect.x - 5), right: Math.min(width, rect.x + rect.width + 5),
    top: Math.max(0, rect.y - 5), bottom: Math.min(viewHeight, rect.y + rect.height + 5),
  } : null;
  const center = hole ? (hole.left + hole.right) / 2 : width / 2;
  const left = Math.min(width - cardWidth - 16, Math.max(16, center - cardWidth / 2));
  const below = hole ? bottomLimit - hole.bottom : 0;
  const above = hole ? hole.top - topLimit : 0;
  const placeBelow = below >= (height || 220) + 14 || below >= above;
  const available = hole ? (placeBelow ? below : above) - 14 : bottomLimit - topLimit;
  const point = !!hole && available >= 140;
  const top = point && hole
    ? placeBelow ? hole.bottom + 14 : Math.max(topLimit, hole.top - 14 - height)
    : Math.max(topLimit, (topLimit + bottomLimit - height) / 2);
  const id = step.topic.replaceAll('-', '_');
  return <View style={[StyleSheet.absoluteFill, styles.overlay]} accessibilityViewIsModal
    onStartShouldSetResponder={() => true}>
    {hole ? <>
      <View style={[styles.shade, { top: 0, left: 0, right: 0, height: hole.top }]}/>
      <View style={[styles.shade, { top: hole.bottom, left: 0, right: 0, bottom: 0 }]}/>
      <View style={[styles.shade, { top: hole.top, height: hole.bottom - hole.top, left: 0, width: hole.left }]}/>
      <View style={[styles.shade, { top: hole.top, height: hole.bottom - hole.top, left: hole.right, right: 0 }]}/>
      <View style={[styles.ring, { left: hole.left, top: hole.top, width: hole.right - hole.left, height: hole.bottom - hole.top }]}/>
    </> : <View style={[StyleSheet.absoluteFill, styles.shade]}/>}
    <View style={[styles.card, { left, top, width: cardWidth, opacity: height ? 1 : 0 }]}
      onLayout={event => setHeight(event.nativeEvent.layout.height)}>
      {point && <View style={[styles.arrow, { left: Math.min(cardWidth - 30, Math.max(12, center - left - 8)),
        ...(placeBelow ? { top: -7 } : { bottom: -7 }) }]}/>}
      <View style={styles.cardHeader}>
        <View style={styles.badge}><MaterialCommunityIcons name="compass-outline" color="#075985" size={20}/></View>
        <Text style={styles.counter}>{index === null ? t('tour_help') : t('tour_counter').replace('{current}', String(index + 1)).replace('{total}', String(total))}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t(index === null ? 'tour_close' : 'tour_skip')}
          onPress={onClose} style={styles.close}><MaterialCommunityIcons name="close" size={22} color="#475569"/></Pressable>
      </View>
      <ScrollView style={{ flexGrow: 0, maxHeight: Math.max(56, (point ? available : bottomLimit - topLimit) - (step.topic === 'language' ? 158 : 108)) }}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{t(('spot_' + id + '_title') as TranslationKey)}</Text>
        <Text style={styles.body}>{t(('spot_' + id + '_body') as TranslationKey)}</Text>
        {step.topic === 'language' && <View style={styles.language}><LanguageDropdownModal /></View>}
      </ScrollView>
      <View style={styles.footer}>
        {index !== null && <Pressable accessibilityRole="button" onPress={onBack ?? onClose} style={styles.secondary}>
          <Text style={styles.link}>{t(onBack ? 'tour_back' : 'tour_skip')}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" onPress={onNext} style={styles.next}>
          <Text style={styles.nextText}>{t(index === null ? 'tour_acknowledge' : index + 1 === total ? 'tour_finish' : 'tour_next')}</Text>
          {index !== null && <MaterialCommunityIcons name={index + 1 === total ? 'check' : 'arrow-right'} size={18} color="white"/>}
        </Pressable>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { zIndex: 100 },
  shade: { position: 'absolute', backgroundColor: 'rgba(9, 20, 37, 0.68)' },
  ring: { position: 'absolute', borderRadius: 12, borderWidth: 2, borderColor: '#7DD3FC', backgroundColor: 'transparent' },
  card: { position: 'absolute', backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12,
    shadowColor: '#0F172A', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  arrow: { position: 'absolute', width: 15, height: 15, backgroundColor: '#fff', transform: [{ rotate: '45deg' }] },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  badge: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#E0F2FE', alignItems: 'center', justifyContent: 'center' },
  counter: { flex: 1, color: '#075985', fontSize: 13, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#0F172A', fontWeight: '800', fontSize: 21, marginTop: 2, marginBottom: 5 },
  body: { color: '#334155', fontSize: 15, lineHeight: 22 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 },
  next: { marginLeft: 'auto', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8,
    backgroundColor: '#0369A1', paddingHorizontal: 15, paddingVertical: 8, minHeight: 44, borderRadius: 10, flexShrink: 1 },
  nextText: { color: '#fff', fontWeight: '700', fontSize: 15, flexShrink: 1 },
  secondary: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
  link: { color: '#0369A1', fontWeight: '700', fontSize: 15, flexShrink: 1 },
  help: { minHeight: 44, flexDirection: 'row', gap: 8, alignItems: 'center' },
  language: { alignSelf: 'flex-start', marginTop: 8 },
});
