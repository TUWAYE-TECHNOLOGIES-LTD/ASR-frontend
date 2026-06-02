/**
 * PaymentModal — lets the user choose MTN or Airtel Money,
 * enter their phone number, and complete the payment flow.
 */

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { usePayment } from '../../hooks/usePayment';
import type { MobileMoneyProvider } from '../../services/payment.service';

interface PaymentModalProps {
    visible: boolean;
    onClose: () => void;
    amount?: number;
    onSuccess?: () => void;
}

const PROVIDERS: { id: MobileMoneyProvider; label: string; color: string; icon: string; prefix: string }[] = [
    { id: 'mtn', label: 'MTN Mobile Money', color: '#FFC107', icon: 'cellphone', prefix: '077 / 078' },
    { id: 'airtel', label: 'Airtel Money', color: '#E53935', icon: 'cellphone-wireless', prefix: '075 / 070' },
];

export default function PaymentModal({ visible, onClose, amount = 5000, onSuccess }: PaymentModalProps) {
    const [selectedProvider, setSelectedProvider] = useState<MobileMoneyProvider | null>(null);
    const [phone, setPhone] = useState('');
    const { status, error, initiateAndPoll, reset } = usePayment();

    const isProcessing = status === 'initiating' || status === 'pending';

    const handlePay = async () => {
        if (!selectedProvider || !phone.trim()) return;
        await initiateAndPoll(selectedProvider, phone.trim(), amount);
    };

    const handleClose = () => {
        reset();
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
                            <Text style={styles.resultSubtitle}>Your premium access has been activated.</Text>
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
                        <>
                            <View style={styles.amountRow}>
                                <Text style={styles.amountLabel}>Amount:</Text>
                                <View style={styles.amountBadge}>
                                    <Text style={styles.amountText}>UGX {amount.toLocaleString()}</Text>
                                </View>
                            </View>

                            <Text style={styles.sectionLabel}>Select Payment Method</Text>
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
                                style={[styles.actionBtn, { backgroundColor: '#29B6F6' }, (!selectedProvider || phone.length < 10) && styles.actionBtnDisabled]}
                                onPress={handlePay}
                                disabled={!selectedProvider || phone.length < 10}
                            >
                                <MaterialCommunityIcons name="lock-open-outline" size={20} color="white" />
                                <Text style={styles.actionBtnText}>Pay UGX {amount.toLocaleString()}</Text>
                            </TouchableOpacity>

                            <Text style={styles.disclaimer}>
                                You'll receive a USSD prompt on your phone. Enter your PIN to complete payment.
                            </Text>
                        </>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: 'white', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 36 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
    amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
    amountLabel: { fontSize: 15, color: '#64748B', fontWeight: '600' },
    amountBadge: { backgroundColor: '#F0FDF4', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: '#BBF7D0' },
    amountText: { fontSize: 16, fontWeight: '800', color: '#16A34A' },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
    providerRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    providerCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E2E8F0', position: 'relative' },
    providerLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', textAlign: 'center', marginTop: 6 },
    providerPrefix: { fontSize: 10, color: '#CBD5E1', marginTop: 3 },
    providerCheck: { position: 'absolute', top: 8, right: 8 },
    phoneInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', marginBottom: 22, overflow: 'hidden' },
    flagBox: { paddingHorizontal: 14, paddingVertical: 14, backgroundColor: '#F1F5F9', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    flagText: { fontSize: 14, fontWeight: '700', color: '#475569' },
    phoneInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600' },
    actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, paddingVertical: 16, marginBottom: 12 },
    actionBtnDisabled: { backgroundColor: '#CBD5E1' },
    actionBtnText: { color: 'white', fontSize: 17, fontWeight: '800' },
    disclaimer: { fontSize: 12, color: '#94A3B8', textAlign: 'center', lineHeight: 18 },
    resultContainer: { alignItems: 'center', paddingVertical: 24, gap: 12 },
    resultTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
    resultSubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },
});
