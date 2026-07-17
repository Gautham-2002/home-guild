import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, JobStatusBadge, Button, Card, BottomSheet, Input, ErrorState } from '@kaamwala/ui';
import { useJobDetail, useSubmitBid } from '@kaamwala/api-client';
import { JobStatus, Urgency } from '@kaamwala/shared-types';
import { format } from 'date-fns';

const URGENCY_LABELS: Record<Urgency, string> = {
  [Urgency.ASAP]:      '🔴 ASAP',
  [Urgency.TODAY]:     '🟠 Today',
  [Urgency.THIS_WEEK]: '🟡 This week',
  [Urgency.FLEXIBLE]:  '🟢 Flexible',
};

const ETA_OPTIONS = [
  { label: '15 min',  value: 15 },
  { label: '30 min',  value: 30 },
  { label: '1 hour',  value: 60 },
  { label: '2 hours', value: 120 },
  { label: 'Tomorrow',value: 1440 },
];

export default function WorkerJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [bidModalOpen, setBidModalOpen] = useState(false);

  const { data: job, isLoading, error, refetch } = useJobDetail(id ?? '');

  if (isLoading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  }

  if (error || !job) {
    return <ErrorState message="Couldn't load job details" onRetry={refetch} />;
  }

  const canBid = job.status === JobStatus.POSTED || job.status === JobStatus.BIDDING;

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.category}>{job.category.name_en}</Text>
          <JobStatusBadge status={job.status} />
        </View>

        <Text style={styles.description}>{job.description}</Text>

        {/* Meta */}
        <Card style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={16} color={theme.colors.text.secondary} />
              <Text style={styles.metaText}>{job.locality ?? 'Location not specified'}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={16} color={theme.colors.text.secondary} />
              <Text style={styles.metaText}>{URGENCY_LABELS[job.urgency]}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={16} color={theme.colors.text.secondary} />
              <Text style={styles.metaText}>
                {format(new Date(job.created_at), 'dd MMM, h:mm a')}
              </Text>
            </View>
          </View>
        </Card>

        {/* Budget */}
        {(job.budget_min || job.budget_max) && (
          <Card style={styles.budgetCard}>
            <Text style={styles.budgetLabel}>Customer's budget</Text>
            <Text style={styles.budgetValue}>
              ₹{job.budget_min ?? 0} – ₹{job.budget_max ?? '—'}
            </Text>
            <Text style={styles.budgetHint}>
              Submit a bid within this range to improve acceptance chances
            </Text>
          </Card>
        )}

        {/* Bid count */}
        {job.bid_count > 0 && (
          <View style={styles.bidCountRow}>
            <Ionicons name="people-outline" size={16} color={theme.colors.text.secondary} />
            <Text style={styles.bidCountText}>
              {job.bid_count} other worker{job.bid_count !== 1 ? 's have' : ' has'} bid on this job
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Sticky bid button */}
      {canBid && (
        <View style={styles.stickyFooter}>
          <Button
            label="Submit Your Bid"
            onPress={() => setBidModalOpen(true)}
            fullWidth
            size="lg"
            variant="secondary"
          />
        </View>
      )}

      {/* Bid modal */}
      <BidModal
        visible={bidModalOpen}
        jobId={id!}
        budgetMin={job.budget_min}
        budgetMax={job.budget_max}
        onClose={() => setBidModalOpen(false)}
        onSuccess={() => {
          setBidModalOpen(false);
          router.back();
        }}
      />
    </>
  );
}

// ── Bid Modal ─────────────────────────────────────────────────────────────────

function BidModal({
  visible, jobId, budgetMin, budgetMax, onClose, onSuccess,
}: {
  visible: boolean;
  jobId: string;
  budgetMin: number | null;
  budgetMax: number | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [etaMinutes, setEtaMinutes] = useState(30);
  const { mutate: submitBid, isPending } = useSubmitBid();

  const amountNum = parseFloat(amount);
  const isValid = amountNum > 0 && amountNum < 100_000;

  const handleSubmit = () => {
    submitBid(
      { job_id: jobId, amount: amountNum, note: note.trim() || undefined, eta_minutes: etaMinutes },
      { onSuccess },
    );
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} snapPoint="80%">
      <Text style={modalStyles.title}>Submit Your Bid</Text>

      {(budgetMin || budgetMax) && (
        <Text style={modalStyles.budgetHint}>
          Customer budget: ₹{budgetMin ?? 0} – ₹{budgetMax ?? '—'}
        </Text>
      )}

      {/* Amount input */}
      <View style={modalStyles.amountRow}>
        <Text style={modalStyles.rupee}>₹</Text>
        <Text
          style={modalStyles.amountInput}
          onPress={() => {}}
        >
          {/* TODO: Replace with proper TextInput for the bid amount */}
          <Text>{amount || '—'}</Text>
        </Text>
      </View>

      <Input
        label=""
        value={amount}
        onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
        placeholder="Enter your bid amount (₹)"
        style={{ marginBottom: theme.spacing.md }}
      />

      <Input
        label="Why should they pick you? (optional)"
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={2}
        maxLength={200}
        placeholder="I have 8 years of experience and carry all tools…"
        helper={`${note.length}/200`}
      />

      {/* ETA chips */}
      <Text style={modalStyles.etaLabel}>Estimated arrival time</Text>
      <View style={modalStyles.etaRow}>
        {ETA_OPTIONS.map((opt) => (
          <View
            key={opt.value}
            style={[modalStyles.etaChip, etaMinutes === opt.value && modalStyles.etaChipActive]}
          >
            <Text
              onPress={() => setEtaMinutes(opt.value)}
              style={[modalStyles.etaText, etaMinutes === opt.value && modalStyles.etaTextActive]}
            >
              {opt.label}
            </Text>
          </View>
        ))}
      </View>

      <Button
        label={isPending ? 'Submitting…' : `Submit Bid — ₹${amount || '—'}`}
        onPress={handleSubmit}
        loading={isPending}
        disabled={!isValid || isPending}
        fullWidth
        variant="secondary"
        style={{ marginTop: theme.spacing.md }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.secondary },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  description: { fontSize: theme.typography.sizes.base, color: theme.colors.text.secondary, lineHeight: theme.typography.sizes.base * theme.typography.lineHeights.normal },
  metaCard: { padding: theme.spacing.md },
  metaRow: { gap: theme.spacing.sm },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  metaText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  budgetCard: { padding: theme.spacing.md, borderColor: theme.colors.secondary, borderWidth: 1.5 },
  budgetLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  budgetValue: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.secondary },
  budgetHint: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary, marginTop: 4 },
  bidCountRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  bidCountText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  stickyFooter: { padding: theme.spacing.lg, backgroundColor: theme.colors.background.primary, borderTopWidth: 1, borderTopColor: theme.colors.border, ...theme.shadows.lg },
});

const modalStyles = StyleSheet.create({
  title: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary, marginBottom: theme.spacing.sm },
  budgetHint: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, marginBottom: theme.spacing.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  rupee: { fontSize: theme.typography.sizes['3xl'], color: theme.colors.secondary, fontWeight: theme.typography.weights.bold },
  amountInput: { fontSize: theme.typography.sizes['3xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary, minWidth: 80 },
  etaLabel: { fontSize: theme.typography.sizes.sm, fontWeight: theme.typography.weights.medium, color: theme.colors.text.primary, marginTop: theme.spacing.sm, marginBottom: theme.spacing.xs },
  etaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  etaChip: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.full, borderWidth: 1.5, borderColor: theme.colors.border },
  etaChipActive: { borderColor: theme.colors.secondary, backgroundColor: theme.colors.secondaryLight },
  etaText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  etaTextActive: { color: theme.colors.secondary, fontWeight: theme.typography.weights.semibold },
});
