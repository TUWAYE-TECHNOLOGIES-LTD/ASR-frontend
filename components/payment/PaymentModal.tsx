import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { usePayment } from '../../hooks/usePayment';
import type { DbPlan, MobileMoneyProvider } from '../../services/payment.service';
import { fetchActivePlans, redeemOrgCode } from '../../services/payment.service';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const PROVIDERS: { id: MobileMoneyProvider; label: string; color: string; icon: string; prefix: string }[] = [
  { id: 'mtn', label: 'MTN Mobile Money', color: '#FFC107', icon: 'cellphone', prefix: '077 / 078' },
  { id: 'airtel', label: 'Airtel Money', color: '#E53935', icon: 'cellphone-wireless', prefix: '075 / 070' },
];

export default function PaymentModal({ visible, onClose, onSuccess }: PaymentModalProps) {
  const [dbPlans, setDbPlans] = useState<DbPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<MobileMoneyProvider | null>(null);
  const [phone, setPhone] = useState('');

  // Organization activation code state
  const [orgCodeInput, setOrgCodeInput] = useState('');
  const [orgRedeemStatus, setOrgRedeemStatus] = useState<{ loading: boolean; message: string; isError: boolean } | null>(null);

  const { status, error, initiateAndPoll, reset } = usePayment();

  useEffect(() => {
    if (visible) {
      fetchActivePlans().then((plans) => {
        // Filter out 0-price freemium plan to target paid individual subscription
        const paidIndividual = plans.filter((p) => p.plan_type === 'individual' && p.price_cents > 0);
        const available = paidIndividual.length > 0 ? paidIndividual : plans.filter((p) => p.plan_type === 'individual');
        
        setDbPlans(available);
        if (available.length > 0) {
          setSelectedPlanId(available[0].id);
        }
      });
    }
  }, [visible]);

  const selectedDbPlan = dbPlans.find((p) => p.id === selectedPlanId);
  const amount = selectedDbPlan ? selectedDbPlan.price_cents / 100 : 10000;
  const planCurrency = selectedDbPlan?.currency || 'UGX';

  const isProcessing = status === 'initiating' || status === 'pending';
  const canPay = !!selectedProvider && phone.length >= 10;

  const handlePay = async () => {
    if (!selectedProvider) return;
    await initiateAndPoll(selectedProvider, phone.trim(), amount, 'individual');
  };

  const handleRedeemCode = async () => {
    if (!orgCodeInput.trim()) return;
    try {
      setOrgRedeemStatus({ loading: true, message: 'Validating organization code...', isError: false });
      const result = await redeemOrgCode(orgCodeInput);
      if (result.success) {
        setOrgRedeemStatus({ loading: false, message: result.message, isError: false });
        setTimeout(() => {
          onSuccess?.();
          handleClose();
        }, 2000);
      } else {
        setOrgRedeemStatus({ loading: false, message: result.message, isError: true });
      }
    } catch (err: any) {
      setOrgRedeemStatus({ loading: false, message: err.message || 'Failed to redeem code.', isError: true });
    }
  };

  const handleClose = () => {
    reset();
    setSelectedProvider(null);
    setPhone('');
    setOrgCodeInput('');
    setOrgRedeemStatus(null);
    onClose();
  };

  const handleSuccessClose = () => {
    onSuccess?.();
    handleClose();
  };

  const handleOpenWebPortal = () => {
    Linking.openURL('https://admin.tuwaye.ai');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        {/* Backdrop touchable to close */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={isProcessing ? undefined : handleClose}
        />

        {/* Bottom Sheet - Plain View so ScrollView receives all touch gestures natively */}
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Unlock Premium</Text>
            {!isProcessing && (
              <TouchableOpacity onPress={handleClose} hitSlop={12}>
                <MaterialCommunityIcons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>

          {/* Success */}
          {status === 'success' && (
            <View style={styles.resultContainer}>
              <MaterialCommunityIcons name="check-circle" size={64} color="#22C55E" />
              <Text style={styles.resultTitle}>Payment Successful!</Text>
              <Text style={styles.resultSubtitle}>Your Premium Individual Subscription has been activated.</Text>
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

          {/* Idle Form with native ScrollView touch handlers */}
          {status === 'idle' && (
            <ScrollView
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              contentContainerStyle={{ paddingBottom: 40 }}
            >
              {/* Dynamic Paid Individual Plan Display */}
              <Text style={styles.sectionLabel}>Individual App Subscription</Text>
              <View style={styles.planCardSelected}>
                <View style={styles.planCardHeader}>
                  <MaterialCommunityIcons name="star-circle" size={28} color="#29B6F6" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planTitle}>{selectedDbPlan?.name || 'Premium Plan'}</Text>
                    <Text style={styles.planPriceText}>
                      {planCurrency} {amount.toLocaleString()} <Text style={styles.planInterval}>/ month</Text>
                    </Text>
                  </View>
                </View>
                <Text style={styles.planDescText}>
                  {selectedDbPlan?.description || 'Unlimited practice sessions, real-time Luganda ASR feedback & detailed audio analysis.'}
                </Text>
              </View>

              {/* Payment Method Selection */}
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

              {/* Mobile Number Input */}
              <Text style={styles.sectionLabel}>Mobile Money Phone Number</Text>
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
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#29B6F6' }, !canPay && styles.actionBtnDisabled]}
                onPress={handlePay}
                disabled={!canPay}
              >
                <MaterialCommunityIcons name="lock-open-outline" size={20} color="white" />
                <Text style={styles.actionBtnText}>Pay {planCurrency} {amount.toLocaleString()}</Text>
              </TouchableOpacity>

              <Text style={styles.disclaimer}>You will receive a Mobile Money PIN prompt on your phone.</Text>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Organization Code Section for Sponsored Patients */}
              <View style={styles.orgSection}>
                <View style={styles.orgHeader}>
                  <MaterialCommunityIcons name="domain" size={22} color="#8B5CF6" />
                  <Text style={styles.orgTitle}>Have an Organization Code?</Text>
                </View>
                <Text style={styles.orgSubtitle}>
                  If your clinic, school, or organization sponsored your account, enter your activation code below to unlock Pro access for free.
                </Text>

                <View style={styles.orgInputRow}>
                  <TextInput
                    style={styles.orgInput}
                    placeholder="e.g. ORG-9330-2026"
                    value={orgCodeInput}
                    onChangeText={setOrgCodeInput}
                    autoCapitalize="characters"
                    placeholderTextColor="#94A3B8"
                  />
                  <TouchableOpacity
                    style={[styles.orgRedeemBtn, !orgCodeInput.trim() && styles.orgRedeemBtnDisabled]}
                    onPress={handleRedeemCode}
                    disabled={!orgCodeInput.trim() || orgRedeemStatus?.loading}
                  >
                    {orgRedeemStatus?.loading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text style={styles.orgRedeemBtnText}>Activate Code</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {orgRedeemStatus?.message ? (
                  <Text style={[styles.orgStatusText, orgRedeemStatus.isError ? styles.textError : styles.textSuccess]}>
                    {orgRedeemStatus.message}
                  </Text>
                ) : null}
              </View>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Clinic & School Leaders Web Portal Notice */}
              <View style={styles.b2bNoticeCard}>
                <MaterialCommunityIcons name="office-building-outline" size={24} color="#0284C7" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.b2bTitle}>Clinic or School Administrator?</Text>
                  <Text style={styles.b2bDesc}>
                    B2B Multi-Seat packages for organizations are managed via our Web Portal. Onboard your clinic or institution at admin.tuwaye.ai.
                  </Text>
                  <TouchableOpacity onPress={handleOpenWebPortal} style={styles.b2bLinkBtn}>
                    <Text style={styles.b2bLinkText}>Visit Web Portal</Text>
                    <MaterialCommunityIcons name="open-in-new" size={14} color="#0284C7" />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: 'white', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 10, maxHeight: '85%', width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 4 },

  // Dynamic Selected Plan Card
  planCardSelected: { backgroundColor: '#F0F9FF', borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: '#0284C7', marginBottom: 20 },
  planCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  planTitle: { fontSize: 16, fontWeight: '800', color: '#0369A1' },
  planPriceText: { fontSize: 18, fontWeight: '900', color: '#0F172A', marginTop: 2 },
  planInterval: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  planDescText: { fontSize: 13, color: '#475569', lineHeight: 18 },

  // Provider cards
  providerRow: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  providerCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E2E8F0', position: 'relative' },
  providerLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', textAlign: 'center', marginTop: 6 },
  providerPrefix: { fontSize: 10, color: '#CBD5E1', marginTop: 3 },
  providerCheck: { position: 'absolute', top: 8, right: 8 },

  // Phone
  phoneInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', marginBottom: 18, overflow: 'hidden' },
  flagBox: { paddingHorizontal: 14, paddingVertical: 14, backgroundColor: '#F1F5F9', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
  flagText: { fontSize: 14, fontWeight: '700', color: '#475569' },
  phoneInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, color: '#1E293B', fontWeight: '600' },

  // Actions
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, paddingVertical: 16, marginBottom: 8 },
  actionBtnDisabled: { backgroundColor: '#CBD5E1' },
  actionBtnText: { color: 'white', fontSize: 16, fontWeight: '800' },
  disclaimer: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginBottom: 16 },

  // Divider
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 16 },

  // Organization Activation Code Section
  orgSection: { backgroundColor: '#F8FAF6', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#DDD6FE' },
  orgHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  orgTitle: { fontSize: 15, fontWeight: '800', color: '#5B21B6' },
  orgSubtitle: { fontSize: 12, color: '#6D28D9', lineHeight: 17, marginBottom: 12 },
  orgInputRow: { flexDirection: 'row', gap: 10 },
  orgInput: { flex: 1, backgroundColor: 'white', borderWidth: 1.5, borderColor: '#C4B5FD', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontWeight: '700', color: '#4C1D95' },
  orgRedeemBtn: { backgroundColor: '#7C3AED', borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center' },
  orgRedeemBtnDisabled: { backgroundColor: '#DDD6FE' },
  orgRedeemBtnText: { color: 'white', fontSize: 13, fontWeight: '800' },
  orgStatusText: { fontSize: 12, fontWeight: '700', marginTop: 10 },
  textSuccess: { color: '#15803D' },
  textError: { color: '#B91C1C' },

  // B2B Notice
  b2bNoticeCard: { flexDirection: 'row', gap: 12, backgroundColor: '#F0F9FF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#BAE6FD', marginTop: 4, marginBottom: 16 },
  b2bTitle: { fontSize: 13, fontWeight: '800', color: '#0369A1' },
  b2bDesc: { fontSize: 11, color: '#0284C7', lineHeight: 16, marginTop: 2, marginBottom: 6 },
  b2bLinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  b2bLinkText: { fontSize: 12, fontWeight: '800', color: '#0284C7', textDecorationLine: 'underline' },

  // Result states
  resultContainer: { alignItems: 'center', paddingVertical: 24, gap: 12 },
  resultTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
  resultSubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },
});
