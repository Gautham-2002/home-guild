import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Button, Input, Card } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';
import { PayoutAccountType } from '@kaamwala/shared-types';

export default function Step7PayoutScreen() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<PayoutAccountType>(PayoutAccountType.UPI);
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isUpi  = accountType === PayoutAccountType.UPI;
  const isBank = accountType === PayoutAccountType.BANK;

  const validate = (): boolean => {
    if (isUpi && !upiId.includes('@')) {
      Alert.alert('Invalid UPI ID', 'Enter a valid UPI ID (e.g. name@upi)');
      return false;
    }
    if (isBank && (!accountNumber || accountNumber.length < 8)) {
      Alert.alert('Invalid account number', 'Enter a valid bank account number');
      return false;
    }
    if (isBank && ifsc.length !== 11) {
      Alert.alert('Invalid IFSC', 'IFSC code must be 11 characters');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSaving(true);

    try {
      await apiClient.post('/workers/payout-account', {
        account_type: accountType,
        ...(isUpi  ? { upi_id: upiId } : {}),
        ...(isBank ? {
          account_number: accountNumber,
          ifsc_code: ifsc.toUpperCase(),
          account_holder_name: accountName,
        } : {}),
      });

      storage.set(StorageKeys.ONBOARDING_STEP, 7);

      // All 7 steps done — go to main app
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Error', 'Could not save payout details. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.stepLabel}>Step 7 of 7 — Last step! 🎉</Text>
        <Text style={styles.title}>Set up payouts</Text>
        <Text style={styles.subtitle}>
          Earnings from completed jobs will be transferred here within 24 hours.
        </Text>

        {/* Account type toggle */}
        <View style={styles.typeRow}>
          {([PayoutAccountType.UPI, PayoutAccountType.BANK] as const).map((type) => (
            <Pressable
              key={type}
              style={[styles.typeCard, accountType === type && styles.typeCardActive]}
              onPress={() => setAccountType(type)}
            >
              <Text style={styles.typeIcon}>{type === PayoutAccountType.UPI ? '📱' : '🏦'}</Text>
              <Text style={[styles.typeLabel, accountType === type && styles.typeLabelActive]}>
                {type === PayoutAccountType.UPI ? 'UPI' : 'Bank Account'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* UPI form */}
        {isUpi && (
          <Input
            label="UPI ID *"
            value={upiId}
            onChangeText={setUpiId}
            placeholder="yourname@upi"
            keyboardType="email-address"
            autoCapitalize="none"
            helper="e.g. 9876543210@paytm, name@ybl, name@okicici"
          />
        )}

        {/* Bank form */}
        {isBank && (
          <View style={styles.bankForm}>
            <Input
              label="Account holder name *"
              value={accountName}
              onChangeText={setAccountName}
              placeholder="Ravi Kumar"
              autoCapitalize="words"
            />
            <Input
              label="Account number *"
              value={accountNumber}
              onChangeText={setAccountNumber}
              placeholder="1234567890"
              keyboardType="number-pad"
            />
            <Input
              label="IFSC code *"
              value={ifsc}
              onChangeText={(t) => setIfsc(t.toUpperCase())}
              placeholder="SBIN0001234"
              autoCapitalize="characters"
              maxLength={11}
            />
          </View>
        )}

        {/* Security note */}
        <Card style={styles.securityNote}>
          <Text style={styles.securityText}>
            🔒 Your payout details are encrypted and stored securely.
            We will never share them with customers.
          </Text>
        </Card>

        <Button
          label={isSaving ? 'Saving…' : 'Complete Setup & Start Working →'}
          onPress={handleSubmit}
          loading={isSaving}
          disabled={isSaving}
          fullWidth
          size="lg"
          style={{ marginTop: theme.spacing.md }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  stepLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  title: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  typeRow: { flexDirection: 'row', gap: theme.spacing.md },
  typeCard: { flex: 1, alignItems: 'center', paddingVertical: theme.spacing.lg, borderRadius: theme.radii.lg, borderWidth: 1.5, borderColor: theme.colors.border, gap: theme.spacing.xs },
  typeCardActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
  typeIcon: { fontSize: 32 },
  typeLabel: { fontSize: theme.typography.sizes.sm, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.secondary },
  typeLabelActive: { color: theme.colors.primary },
  bankForm: { gap: theme.spacing.md },
  securityNote: { backgroundColor: theme.colors.background.secondary, padding: theme.spacing.md },
  securityText: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary, lineHeight: theme.typography.sizes.xs * theme.typography.lineHeights.loose },
});
