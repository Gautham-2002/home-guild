import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Switch,
  RefreshControl,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  theme,
  JobStatusBadge,
  Card,
  EmptyState,
  ErrorState,
  CardSkeleton,
} from '@kaamwala/ui';
import {
  useInfiniteJobFeed,
  useToggleAvailability,
} from '@kaamwala/api-client';
import type { JobSummaryDto } from '@kaamwala/shared-types';
import { Urgency } from '@kaamwala/shared-types';
import { format } from 'date-fns';

// TODO Week 6: bid submission modal (BidModal component)
// TODO Week 6: real availability state from /workers/profile-me

const URGENCY_LABEL: Record<Urgency, string> = {
  [Urgency.ASAP]:      '🔴 ASAP',
  [Urgency.TODAY]:     '🟠 Today',
  [Urgency.THIS_WEEK]: '🟡 This week',
  [Urgency.FLEXIBLE]:  '🟢 Flexible',
};

export default function JobFeedScreen() {
  const router = useRouter();
  const [isAvailable, setIsAvailable] = useState(true);
  const { mutate: toggleAvailability } = useToggleAvailability();

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useInfiniteJobFeed();

  const jobs = data?.pages.flatMap((p) => p.data ?? []) ?? [];

  const handleToggleAvailability = (value: boolean) => {
    setIsAvailable(value); // Optimistic update
    toggleAvailability(value, {
      onError: () => setIsAvailable(!value), // Revert on error
    });
  };

  return (
    <View style={styles.screen}>
      {/* Availability toggle */}
      <View style={styles.availabilityBar}>
        <View style={styles.availabilityLeft}>
          <View style={[styles.dot, { backgroundColor: isAvailable ? theme.colors.secondary : theme.colors.error }]} />
          <Text style={styles.availabilityText}>
            {isAvailable ? 'Available for work' : 'Not available'}
          </Text>
        </View>
        <Switch
          value={isAvailable}
          onValueChange={handleToggleAvailability}
          trackColor={{ false: theme.colors.border, true: theme.colors.secondary }}
          thumbColor="#fff"
        />
      </View>

      {!isAvailable && (
        <View style={styles.offlineBanner}>
          <Ionicons name="eye-off-outline" size={14} color={theme.colors.error} />
          <Text style={styles.offlineBannerText}>
            You won't receive new job requests while unavailable
          </Text>
        </View>
      )}

      {isLoading ? (
        <View style={styles.loadingList}>
          {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
        </View>
      ) : error ? (
        <ErrorState message="Couldn't load jobs" onRetry={refetch} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={theme.colors.secondary}
            />
          }
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator color={theme.colors.secondary} style={{ padding: theme.spacing.lg }} />
            ) : null
          }
          renderItem={({ item }) => (
            <JobFeedCard
              job={item}
              onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: item.id } })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="briefcase-outline"
              title="No jobs near you right now"
              subtitle="Check back soon or expand your service radius in profile settings"
            />
          }
        />
      )}
    </View>
  );
}

function JobFeedCard({ job, onPress }: { job: JobSummaryDto; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={styles.jobCard}>
      {/* Header row */}
      <View style={styles.jobHeader}>
        <Text style={styles.jobCategory}>{job.category.name_en}</Text>
        <Text style={styles.urgency}>{URGENCY_LABEL[job.urgency]}</Text>
      </View>

      {/* Description */}
      <Text style={styles.jobDesc} numberOfLines={3}>
        {job.description}
      </Text>

      {/* Budget */}
      {(job.budget_min || job.budget_max) && (
        <Text style={styles.budget}>
          Budget: ₹{job.budget_min ?? 0} – ₹{job.budget_max ?? '—'}
        </Text>
      )}

      {/* Footer */}
      <View style={styles.jobFooter}>
        {job.locality && (
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={12} color={theme.colors.text.secondary} />
            <Text style={styles.metaText}>{job.locality}</Text>
          </View>
        )}
        <Text style={styles.metaText}>{format(new Date(job.created_at), 'dd MMM, h:mm a')}</Text>
      </View>

      {/* Bid button */}
      <Pressable
        style={({ pressed }) => [styles.bidButton, pressed && { opacity: 0.8 }]}
        onPress={onPress}
      >
        <Text style={styles.bidButtonText}>View & Bid →</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.secondary },
  availabilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  availabilityLeft: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  availabilityText: { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.errorLight,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  offlineBannerText: { fontSize: theme.typography.sizes.xs, color: theme.colors.error },
  loadingList: { padding: theme.spacing.lg, gap: theme.spacing.md },
  list: { padding: theme.spacing.md, gap: theme.spacing.sm, flexGrow: 1 },
  jobCard: {},
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  jobCategory: { fontSize: theme.typography.sizes.lg, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  urgency: { fontSize: theme.typography.sizes.xs, fontWeight: theme.typography.weights.medium },
  jobDesc: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, lineHeight: theme.typography.sizes.sm * theme.typography.lineHeights.normal, marginBottom: theme.spacing.sm },
  budget: { fontSize: theme.typography.sizes.sm, color: theme.colors.secondary, fontWeight: theme.typography.weights.semibold, marginBottom: theme.spacing.sm },
  jobFooter: { flexDirection: 'row', gap: theme.spacing.md, marginBottom: theme.spacing.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  metaText: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary },
  bidButton: {
    backgroundColor: theme.colors.secondary,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
    alignItems: 'center',
  },
  bidButtonText: { color: '#fff', fontSize: theme.typography.sizes.sm, fontWeight: theme.typography.weights.semibold },
});
