import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, JobStatusBadge, Button, Card, Avatar, StarRating, ErrorState } from '@kaamwala/ui';
import { useJobDetail, useJobBids, useAcceptBid } from '@kaamwala/api-client';
import { JobStatus, BidStatus } from '@kaamwala/shared-types';
import { format } from 'date-fns';

// TODO Week 7: Razorpay checkout integration (Week 7 task)
// TODO Week 7: Payment waiting state with push notification listener

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const {
    data: job,
    isLoading: jobLoading,
    error: jobError,
    refetch: refetchJob,
  } = useJobDetail(id ?? '');

  const {
    data: bids,
    isLoading: bidsLoading,
  } = useJobBids(id ?? '');

  if (jobLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  if (jobError || !job) {
    return <ErrorState message="Couldn't load job details" onRetry={refetchJob} />;
  }

  const isAwaitingBids = job.status === JobStatus.BIDDING || job.status === JobStatus.POSTED;
  const isMatched = job.status === JobStatus.MATCHED || job.status === JobStatus.IN_PROGRESS;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Job status + category */}
      <View style={styles.statusRow}>
        <Text style={styles.category}>{job.category.name_en}</Text>
        <JobStatusBadge status={job.status} />
      </View>

      {/* Description */}
      <Text style={styles.description}>{job.description}</Text>

      {/* Meta row */}
      <View style={styles.metaRow}>
        {job.locality && (
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={14} color={theme.colors.text.secondary} />
            <Text style={styles.metaText}>{job.locality}</Text>
          </View>
        )}
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={14} color={theme.colors.text.secondary} />
          <Text style={styles.metaText}>Posted {format(new Date(job.created_at), 'dd MMM, h:mm a')}</Text>
        </View>
      </View>

      {/* Budget */}
      {(job.budget_min || job.budget_max) && (
        <Card style={styles.budgetCard}>
          <Text style={styles.budgetLabel}>Your budget</Text>
          <Text style={styles.budgetAmount}>
            ₹{job.budget_min ?? 0} — ₹{job.budget_max ?? '—'}
          </Text>
        </Card>
      )}

      {/* ── Bidding state: show list of bids ── */}
      {isAwaitingBids && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {bids?.length
              ? `${bids.length} bid${bids.length !== 1 ? 's' : ''} received`
              : 'Waiting for bids…'}
          </Text>

          {bidsLoading && <ActivityIndicator color={theme.colors.primary} />}

          {bids?.map((bid) => (
            <BidCard
              key={bid.id}
              bid={bid}
              jobId={id!}
              onAccepted={() => refetchJob()}
            />
          ))}

          {bids?.length === 0 && !bidsLoading && (
            <Text style={styles.noBids}>
              Workers near you have been notified. Check back in a few minutes.
            </Text>
          )}
        </View>
      )}

      {/* ── Matched state: show chat + complete buttons ── */}
      {isMatched && (
        <View style={styles.section}>
          <Card style={styles.matchedCard}>
            <Text style={styles.matchedTitle}>Worker matched!</Text>
            <Text style={styles.matchedSubtitle}>
              You can chat with your worker and mark the job complete once done.
            </Text>
          </Card>

          <Button
            label="Open Chat"
            onPress={() => router.push({ pathname: '/chat/[jobId]', params: { jobId: id } })}
            variant="primary"
            fullWidth
          />

          {job.status === JobStatus.IN_PROGRESS && (
            <Button
              label="Mark as Complete"
              onPress={() => {/* TODO Week 7 */}}
              variant="secondary"
              fullWidth
            />
          )}
        </View>
      )}
    </ScrollView>
  );
}

// ── Bid card sub-component ────────────────────────────────────────────────────

function BidCard({
  bid,
  jobId,
  onAccepted,
}: {
  bid: import('@kaamwala/shared-types').BidDto;
  jobId: string;
  onAccepted: () => void;
}) {
  const { mutate: acceptBid, isPending } = useAcceptBid();

  const handleAccept = () => {
    // TODO Week 7: trigger Razorpay checkout after this
    acceptBid({ jobId, bidId: bid.id }, { onSuccess: onAccepted });
  };

  return (
    <Card style={styles.bidCard}>
      <View style={styles.bidHeader}>
        <Avatar size="md" />
        <View style={styles.bidInfo}>
          <Text style={styles.bidAmount}>₹{bid.amount}</Text>
          {bid.eta_minutes && (
            <Text style={styles.bidEta}>Arrives in ~{bid.eta_minutes} min</Text>
          )}
        </View>
        <Button
          label="Accept"
          size="sm"
          onPress={handleAccept}
          loading={isPending}
          disabled={isPending}
        />
      </View>
      {bid.note && <Text style={styles.bidNote}>{bid.note}</Text>}
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  category: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  description: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.base * theme.typography.lineHeights.normal,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  budgetCard: {
    padding: theme.spacing.md,
  },
  budgetLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
  },
  budgetAmount: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
    marginTop: 2,
  },
  section: {
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  noBids: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    padding: theme.spacing.lg,
  },
  bidCard: {},
  bidHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  bidInfo: {
    flex: 1,
  },
  bidAmount: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  bidEta: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  bidNote: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing.sm,
    fontStyle: 'italic',
  },
  matchedCard: {
    backgroundColor: theme.colors.secondaryLight,
    borderColor: theme.colors.secondary,
    padding: theme.spacing.md,
  },
  matchedTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.secondary,
  },
  matchedSubtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing.xs,
  },
});
