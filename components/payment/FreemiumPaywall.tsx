import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import PaymentModal from './PaymentModal';
import { FreemiumReason } from '../../hooks/useFreemium';

interface FreemiumPaywallProps {
    /** Small inline notice for screens where communication controls take priority. */
    compact?: boolean;
    reason?: FreemiumReason;
    phrasesCount?: number;
    maxPhrases?: number;
    orgName?: string;
    title?: string;
    message?: string;
    /** Show "X days left" trial banner instead of hard paywall */
    trialBanner?: boolean;
    trialDaysLeft?: number;
    onUnlocked?: () => void;
}

/**
 * Dynamic, context-aware paywall banner — adapts message, title, and theme to exact user scenario.
 */
export function FreemiumPaywall({
    compact = false,
    reason,
    phrasesCount = 0,
    maxPhrases = 5,
    orgName,
    title: customTitle,
    message: customMessage,
    trialBanner = false,
    trialDaysLeft = 0,
    onUnlocked,
}: FreemiumPaywallProps) {
    const [modalVisible, setModalVisible] = useState(false);

    if (!reason || reason === 'premium_active') {
        return null; // Premium user or resolving state — hide paywall banner completely
    }

    if (trialBanner || reason === 'trial_active') {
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

    // Determine content and theme based on scenario
    let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'crown';
    let title = customTitle || '';
    let message = customMessage || '';
    let btnText = 'Unlock Premium';
    let theme = THEMES.themeAmber;

    if (reason === 'org_expired') {
        iconName = 'office-building-remove-outline';
        title = 'Organization Sponsorship Expired';
        message = `Your sponsored access under ${orgName || 'your organization'} has expired. Upgrade to individual Pro or contact your clinic administrator to renew.`;
        btnText = 'Upgrade to Pro';
        theme = THEMES.themeRed;
    } else if (reason === 'individual_expired') {
        iconName = 'clock-alert-outline';
        title = 'Pro Subscription Expired';
        message = 'Your Pro subscription has expired. Renew your plan to restore unlimited phrase storage, recordings, and clinical tools.';
        btnText = 'Renew Subscription';
        theme = THEMES.themeAmber;
    } else if (reason === 'phrase_limit_reached' || phrasesCount >= maxPhrases) {
        iconName = 'crown';
        title = `Phrase Limit Reached (${phrasesCount}/${maxPhrases})`;
        message = `Free users can store up to ${maxPhrases} phrases. Upgrade to Pro to save unlimited phrases.`;
        btnText = 'Unlock Unlimited Phrases';
        theme = THEMES.themeAmber;
    } else if (reason === 'freemium_active') {
        iconName = 'information-outline';
        title = `Freemium Plan (${phrasesCount}/${maxPhrases} Phrases Used)`;
        message = `You are currently on the Freemium plan (${phrasesCount} of ${maxPhrases} phrases stored). Upgrade to Pro to unlock unlimited storage & speech recordings.`;
        btnText = 'Upgrade to Pro';
        theme = THEMES.themeBlue;
    } else {
        // Fallback for custom title/message
        title = title || 'Upgrade to Tuwaye AI Pro';
        message = message || `Free users get basic access. Upgrade to Pro for unlimited feature access.`;
        btnText = 'Unlock Premium';
    }

    if (compact) {
        const label = reason === 'org_expired' ? 'Sponsorship expired'
            : reason === 'individual_expired' ? 'Pro plan expired'
            : reason === 'phrase_limit_reached' || phrasesCount >= maxPhrases
                ? `Phrase limit · ${phrasesCount}/${maxPhrases} saved`
                : `Free plan · ${phrasesCount}/${maxPhrases} phrases saved`;
        return <>
            <View style={[styles.compact, theme.container]}>
                <MaterialCommunityIcons name={iconName} size={19} color={theme.iconColor} />
                <Text style={[styles.compactText, { color: theme.titleColor }]}>{label}</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="View subscription plans"
                    style={styles.compactButton} onPress={() => setModalVisible(true)}>
                    <Text style={[styles.compactButtonText, { color: theme.titleColor }]}>
                        {reason === 'individual_expired' ? 'Renew' : 'View plans'}
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={17} color={theme.iconColor}/>
                </TouchableOpacity>
            </View>
            <PaymentModal visible={modalVisible} onClose={() => setModalVisible(false)}
                onSuccess={() => { setModalVisible(false); onUnlocked?.(); }}/>
        </>;
    }

    return (
        <>
            <View style={[styles.container, theme.container]}>
                <MaterialCommunityIcons name={iconName} size={32} color={theme.iconColor} />
                <Text style={[styles.title, { color: theme.titleColor }]}>{title}</Text>
                <Text style={[styles.message, { color: theme.messageColor }]}>{message}</Text>
                <TouchableOpacity style={[styles.btn, { backgroundColor: theme.btnBg }]} onPress={() => setModalVisible(true)}>
                    <MaterialCommunityIcons name="lock-open-outline" size={16} color="white" />
                    <Text style={styles.btnText}>{btnText}</Text>
                </TouchableOpacity>
                <Text style={[styles.hint, { color: theme.messageColor }]}>
                    Individual · UGX 10,000 &nbsp;|&nbsp; Organisation · UGX 500,000
                </Text>
            </View>
            <PaymentModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSuccess={() => { setModalVisible(false); onUnlocked?.(); }}
            />
        </>
    );
}

const THEMES = {
    themeAmber: {
        container: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
        iconColor: '#F59E0B',
        titleColor: '#92400E',
        messageColor: '#B45309',
        btnBg: '#F59E0B',
    },
    themeRed: {
        container: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
        iconColor: '#EF4444',
        titleColor: '#991B1B',
        messageColor: '#B91C1C',
        btnBg: '#EF4444',
    },
    themeBlue: {
        container: { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' },
        iconColor: '#0284C7',
        titleColor: '#075985',
        messageColor: '#0369A1',
        btnBg: '#0284C7',
    },
};

const styles = StyleSheet.create({
    compact: { marginHorizontal: 16, marginVertical: 8, paddingHorizontal: 12,
        paddingVertical: 4, borderRadius: 12, borderWidth: 1,
        flexDirection: 'row', alignItems: 'center', gap: 8 },
    compactText: { flex: 1, fontSize: 12, lineHeight: 18, fontWeight: '600' },
    compactButton: { minHeight: 44, paddingHorizontal: 4, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center', gap: 2 },
    compactButtonText: { fontSize: 12, fontWeight: '800' },
    container: {
        margin: 16,
        borderRadius: 20,
        borderWidth: 1.5,
        padding: 24,
        alignItems: 'center',
        gap: 10,
    },
    title: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
    message: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 14,
        marginTop: 4,
    },
    btnText: { color: 'white', fontWeight: '800', fontSize: 14 },
    hint: { fontSize: 11, opacity: 0.9 },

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

