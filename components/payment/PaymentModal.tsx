import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { usePayment } from '../../hooks/usePayment';
import type { MobileMoneyProvider, PlanType } from '../../services/payment.service';
import { PLAN_DESCRIPTIONS, PLAN_LABELS, PLAN_PRICES } from '../../services/payment.service';

interface PaymentModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

const PROVIDERS: { id: MobileMoneyProvider; label: string; color: string; icon: string; prefix: string }[] = [
    { id: 'mtn', label: 'MTN Mobile Money', color: '#FFC107', icon: 'cellphone', prefix: '077 / 078' },
    { id: 'airtel', label: 'Airtel Money', color: '#E53935', icon: 'cellphone-wireless', prefix: '075 / 070' },
];

const PLANS: { id: PlanType; icon: string; color: string }[] = [
    { id: 'individual', icon: 'account-outline', color: '#29B6F6' },
    { id: 'organisation', icon: 'office-building-outline', color: '#8B5CF6' },
];

export default function PaymentModal({ visible, onClose, onSuccess }: PaymentModalProps) {
    const [selectedPlan, setSelectedPlan] = useState<PlanType | null>(null);
    const [selectedProvider, setSelectedProvider] = useState<MobileMoneyProvider | null>(null);
    const [phone, setPhone] = useState('');
    const { status, error, initiateAndPoll, reset } = usePayment();

    const amount = selectedPlan ? PLAN_PRICES[selectedPlan] : 0;
    const isProcessing = status === 'initiating' || status === 'pending';
    const canPay = !!selectedPlan && !!selectedProvider && phone.length >= 10;

    const handlePay = async () => {
        if (!selectedProvider || !selectedPlan) return;
        await initiateAndPoll(selectedProvider, phone.trim(), amount, selectedPlan);
    };

    const handleClose = () => {
        reset();
        setSelectedPlan(null);
        setSelectedProvider(null);
        setPhone('');
        onClose();
    };

    const handleSuccessClose = () => {
        onSuccess?.();
        handleClose();
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
            <Pressable style={styles.overlay} onPress={isProcessing ? undefined : handleClose}>
                <Pressable style={styles.sheet}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Unlock Premium</Text>
                        {!isProcessing && (
                            <TouchableOpacity onPress={handleClose} hitSlop={8}>
                                <MaterialCommunityIcons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Success */}
                    {status === 'success' && (
                        <View style={styles.resultContainer}>
                            <MaterialCommunityIcons name="check-circle" size={64} color="#22C55E" />
                            <Text style={styles.resultTitle}>Payment Successful!</Text>
                            <Text style={styles.resultSubtitle}>
                                Your {selectedPlan ? PLAN_LABELS[selectedPlan] : ''} plan has been activated.
                            </Text>
                            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#22C55E' }]} onPress={handleSuccessClose}>
                                <Text style={styles.actionBtnText}>Continue</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Failed / Error */}
                    {(status === 'failed' || status === 'error') && (
                        <View style={styles.resultContainer}>
                            <MaterialCommunityIcons name="close-circle" size={64} color="#EF4444" />
                            <Text style={styles.resultTitle}>{status === 'failed' ? 'Payment Not Completed' : 'Something Went Wrong'}</Text>
                            <Text style={styles.resultSubtitle}>{error}</Text>
                            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EF4444' }]} onPress={() => reset()}>
                                <Text style={styles.actionBtnText}>Try Again</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Processing */}
                    {isProcessing && (
                        <View style={styles.resultContainer}>
                            <ActivityIndicator size="large" color="#29B6F6" style={{ marginBottom: 16 }} />
                            <Text style={styles.resultTitle}>{status === 'initiating' ? 'Sending Request…' : 'Waiting for Approval'}</Text>
                            <Text style={styles.resultSubtitle}>
                                Check your phone for the {selectedProvider === 'mtn' ? 'MTN Mobile Money' : 'Airtel Money'} prompt and enter your PIN.
                            </Text>
                        </View>
                    )}

                    {/* Idle form */}
                    {status === 'idle' && (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {/* Plan selection */}
                            <Text style={styles.sectionLabel}>Choose Your Plan</Text>
                            <View style={styles.planRow}>
                                {PLANS.map((p) => {
                                    const selected = selectedPlan === p.id;
                                    return (
                                        <TouchableOpacity
                                            key={p.id}
                                            style={[styles.planCard, selected && { borderColor: p.color, borderWidth: 2, backgroundColor: p.color + '12' }]}
                                            onPress={() => setSelectedPlan(p.id)}
                                        >
                                            {selected && (
                                                <MaterialCommunityIcons name="check-circle" size={18} color={p.color} style={styles.planCheck} />
                                            )}
                                            <MaterialCommunityIcons name={p.icon as any} size={32} color={selected ? p.color : '#94A3B8'} />
                                            <Text style={[styles.planLabel, selected && { color: p.color }]}>{PLAN_LABELS[p.id]}</Text>
                                            <Text style={[styles.planPrice, selected && { color: p.color }]}>
                                                UGX {PLAN_PRICES[p.id].toLocaleString()}
                                            </Text>
                                            <Text style={styles.planDesc}>{PLAN_DESCRIPTIONS[p.id]}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {/* Payment method */}
                            <Text style={styles.sectionLabel}>Payment Method</Text>
                            <View style={styles.providerRow}>
                                {PROVIDERS.map((p) => {
                                    const selected = selectedProvider === p.id;
                                    return (
                                        <TouchableOpacity
                                            key={p.id}
                                            style={[styles.providerCard, selected && { borderColor: p.color, borderWidth: 2, backgroundColor: p.color + '15' }]}
                                            onPress={() => setSelectedProvider(p.id)}
                                        >
                                            <MaterialCommunityIcons name={p.icon as any} size={28} color={selected ? p.color : '#94A3B8'} />
                                            <Text style={[styles.providerLabel, selected && { color: p.color }]}>{p.label}</Text>
                                            <Text style={styles.providerPrefix}>{p.prefix}</Text>
                                            {selected && (
                                                <MaterialCommunityIcons name="check-circle" size={18} color={p.color} style={styles.providerCheck} />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {/* Phone number */}
                            <Text style={styles.sectionLabel}>Mobile Number</Text>
                            <View style={styles.phoneInputRow}>
                                <View style={styles.flagBox}>
                                    <Text style={styles.flagText}>🇺🇬 +256</Text>
                                </View>
                                <TextInput
                                    style={styles.phoneInput}
                                    placeholder="07X XXX XXXX"
                                    keyboardType="phone-pad"
                                    maxLength={10}
                                    value={phone}
                                    onChangeText={setPhone}
                                    placeholderTextColor="#CBD5E1"
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.actionBtn, { backgroundColor: '#29B6F6' }, !canPay && styles.actionBtnDisabled]}
                                onPress={handlePay}
                                disabled={!canPay}
                            >
                                <MaterialCommunityIcons name="lock-open-outline" size={20} color="white" />
                                <Text style={styles.actionBtnText}>
                                    {selectedPlan ? `Pay UGX ${PLAN_PRICES[selectedPlan].toLocaleString()}` : 'Select a Plan'}
                                </Text>
                            </TouchableOpacity>

                            <Text style={styles.disclaimer}>
                                You'll receive a USSD prompt on your phone. Enter your PIN to complete payment.
                            </Text>
                        </ScrollView>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: 'white', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 36, maxHeight: '90%' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },

    // Plan cards
    planRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    planCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E2E8F0', position: 'relative', gap: 4 },
    planCheck: { position: 'absolute', top: 8, right: 8 },
    planLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', marginTop: 4 },
    planPrice: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
    planDesc: { fontSize: 10, color: '#94A3B8', textAlign: 'center', lineHeight: 14, marginTop: 2 },

    // Provider cards
    providerRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    providerCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E2E8F0', position: 'relative' },
    providerLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', textAlign: 'center', marginTop: 6 },
    providerPrefix: { fontSize: 10, color: '#CBD5E1', marginTop: 3 },
    providerCheck: { position: 'absolute', top: 8, right: 8 },

    // Phone
    phoneInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', marginBottom: 22, overflow: 'hidden' },
    flagBox: { paddingHorizontal: 14, paddingVertical: 14, backgroundColor: '#F1F5F9', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    flagText: { fontSize: 14, fontWeight: '700', color: '#475569' },
    phoneInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600' },

    // Actions
    actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, paddingVertical: 16, marginBottom: 12 },
    actionBtnDisabled: { backgroundColor: '#CBD5E1' },
    actionBtnText: { color: 'white', fontSize: 17, fontWeight: '800' },
    disclaimer: { fontSize: 12, color: '#94A3B8', textAlign: 'center', lineHeight: 18, marginBottom: 8 },

    // Result states
    resultContainer: { alignItems: 'center', paddingVertical: 24, gap: 12 },
    resultTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
    resultSubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },
});
