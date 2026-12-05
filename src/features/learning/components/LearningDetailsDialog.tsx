import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../../../../contexts/LanguageContext';

export function LearningDetailsDialog({ visible, title, onClose, children }: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={[styles.frame, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
      <Pressable style={styles.backdrop} accessible={false} onPress={onClose} />
      <View style={styles.dialog} accessibilityViewIsModal>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('tour_close')}
            onPress={onClose} style={styles.close}>
            <MaterialCommunityIcons name="close" color="#475569" size={22} />
          </Pressable>
        </View>
        <ScrollView bounces={false} style={styles.scroll} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  frame: { flex: 1, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.55)' },
  dialog: { width: '100%', maxWidth: 440, maxHeight: '100%', flexShrink: 1, backgroundColor: '#fff', borderRadius: 22, padding: 18 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontWeight: '800', color: '#0F172A', fontSize: 20 },
  close: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 12, paddingBottom: 4 },
});
