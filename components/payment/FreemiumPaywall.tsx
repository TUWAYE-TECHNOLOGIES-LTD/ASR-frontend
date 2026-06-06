import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import PaymentModal from './PaymentModal';

interface FreemiumPaywallProps {
    title?: string;
    message: string;
    /** Show "X days left" trial banner instead of hard paywall */
    trialBanner?: boolean;
    trialDaysLeft?: number;
    onUnlocked?: () => void;
}

/**
 * Inline paywall banner — used inside screens to block specific actions.
 * Lighter than SubscriptionGuard (doesn't replace the whole screen).
 */
export function FreemiumPaywall({
    title,
    message,
    trialBanner = false,
    trialDaysLeft = 0,
    onUnlocked,
}: FreemiumPaywallProps) {
    const [modalVisible, setModalVisible] = useState(false);

    if (trialBanner) {
        return (
            <View style={styles.trialBanner}>
                <MaterialCommunityIcons name="clock-outline" size={18} color="#F59E0B" />
                <Text style={styles.trialText}>
                    Free trial: <Text style={styles.trialBold}>{trialDaysLeft} day{trialDaysLeft !== 1 ? 's' : ''} left</Text>
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.trialBtn}>
                    <Text style={styles.trialBtnText}>Upgrade</Text>
                </TouchableOpacity>
                <PaymentModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSuccess={() => { setModalVisible(false); onUnlocked?.(); }}
                />
            </View>
        );
    }

    return (
        <>
            <View style={styles.container}>
                <MaterialCommunityIcons name="crown" size={32} color="#F59E0B" />
                {title && <Text style={styles.title}>{title}</Text>}
                <Text style={styles.message}>{message}</Text>
                <TouchableOpacity style={styles.btn} onPress={() => setModalVisible(true)}>
                    <MaterialCommunityIcons name="lock-open-outline" size={16} color="white" />
                    <Text style={styles.btnText}>Unlock Premium</Text>
                </TouchableOpacity>
                <Text style={styles.hint}>Individual · UGX 10,000 &nbsp;|&nbsp; Organisation · UGX 500,000</Text>
            </View>
            <PaymentModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSuccess={() => { setModalVisible(false); onUnlocked?.(); }}
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        margin: 16,
        backgroundColor: '#FFFBEB',
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#FDE68A',
        padding: 24,
        alignItems: 'center',
        gap: 10,
    },
    title: { fontSize: 17, fontWeight: '800', color: '#92400E', textAlign: 'center' },
    message: { fontSize: 13, color: '#B45309', textAlign: 'center', lineHeight: 20 },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F59E0B',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 14,
        marginTop: 4,
    },
    btnText: { color: 'white', fontWeight: '800', fontSize: 14 },
    hint: { fontSize: 11, color: '#B45309' },

    // Trial banner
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
    trialBtn: {
        backgroundColor: '#F59E0B',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 10,
    },
    trialBtnText: { color: 'white', fontWeight: '800', fontSize: 12 },
});
