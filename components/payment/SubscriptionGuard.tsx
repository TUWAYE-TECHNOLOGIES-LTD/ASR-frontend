import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { usePayment } from '../../hooks/usePayment';
import PaymentModal from './PaymentModal';
import { refreshAccess } from '../../services/subscription.service';

interface SubscriptionGuardProps {
    /** Content shown only to premium users */
    children: React.ReactNode;
    /**
     * Which plan is required to access this content.
     * Defaults to 'individual' (any paid plan).
     */
    requiredPlan?: 'individual' | 'organisation';
    /** Optional custom message shown on the paywall */
    message?: string;
    /** Optional feature name shown on the paywall */
    featureName?: string;
}

/**
 * Wraps premium-only content. Shows a paywall when the user is not subscribed.
 *
 * Usage:
 * ```tsx
 * <SubscriptionGuard featureName="Detailed Feedback">
 *   <FeedbackScreen />
 * </SubscriptionGuard>
 * ```
 */
export function SubscriptionGuard({
    children,
    requiredPlan = 'individual',
    message,
    featureName,
}: SubscriptionGuardProps) {
    const { isPremium, planType, isHydrated, isSyncing, accessError } = usePayment();
    const [modalVisible, setModalVisible] = useState(false);

    // While store is hydrating or syncing from Supabase, render nothing (avoids flicker)
    if (!isHydrated || isSyncing) return <View style={styles.container}><Text>Checking your access…</Text></View>;
    if (accessError) return <View style={styles.container}>
        <Text>{accessError}</Text>
        <TouchableOpacity onPress={() => { void refreshAccess().catch(() => undefined); }}><Text>Retry</Text></TouchableOpacity>
    </View>;

    // Organisation features require the organisation plan specifically
    const hasAccess =
        isPremium &&
        (requiredPlan === 'individual' || planType === 'organisation');

    if (hasAccess) {
        return <>{children}</>;
    }

    return (
        <>
            <View style={styles.container}>
                <View style={styles.iconRing}>
                    <MaterialCommunityIcons name="crown" size={40} color="#F59E0B" />
                </View>

                <Text style={styles.title}>
                    {featureName ? `${featureName} is Premium` : 'Premium Feature'}
                </Text>

                <Text style={styles.body}>
                    {message ??
                        (requiredPlan === 'organisation'
                            ? 'This feature is available on the Organisation plan.'
                            : 'Upgrade to unlock this feature and get the full Tuwaye AI experience.')}
                </Text>

                {requiredPlan === 'organisation' && isPremium && planType === 'individual' && (
                    <View style={styles.upgradeBadge}>
                        <Text style={styles.upgradeBadgeText}>Upgrade from Individual → Organisation</Text>
                    </View>
                )}

                <TouchableOpacity style={styles.btn} onPress={() => setModalVisible(true)}>
                    <MaterialCommunityIcons name="lock-open-outline" size={18} color="white" />
                    <Text style={styles.btnText}>
                        {isPremium ? 'Upgrade Plan' : 'Unlock Premium'}
                    </Text>
                </TouchableOpacity>

                <Text style={styles.priceHint}>
                    Individual · UGX 10,000 &nbsp;|&nbsp; Organisation · UGX 500,000
                </Text>
            </View>

            <PaymentModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSuccess={() => setModalVisible(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        backgroundColor: '#FFFBEB',
        borderRadius: 24,
        margin: 16,
        gap: 14,
        borderWidth: 1.5,
        borderColor: '#FDE68A',
    },
    iconRing: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FEF3C7',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
        borderWidth: 2,
        borderColor: '#FDE68A',
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: '#92400E',
        textAlign: 'center',
    },
    body: {
        fontSize: 14,
        color: '#B45309',
        textAlign: 'center',
        lineHeight: 20,
    },
    upgradeBadge: {
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#FDE68A',
    },
    upgradeBadgeText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#92400E',
    },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F59E0B',
        paddingHorizontal: 28,
        paddingVertical: 14,
        borderRadius: 16,
        marginTop: 4,
    },
    btnText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '800',
    },
    priceHint: {
        fontSize: 11,
        color: '#B45309',
        textAlign: 'center',
    },
});
