import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  theme,
  JobStatusBadge,
  Card,
  EmptyState,
  ErrorState,
  ListItemSkeleton,
} from '@kaamwala/ui';
import { useMyJobs } from '@kaamwala/api-client';
import type { JobSummaryDto } from '@kaamwala/shared-types';
import { JobStatus } from '@kaamwala/shared-types';
import { format } from 'date-fns';

type Tab = 'active' | 'completed';

const ACTIVE_STATUSES = [
  JobStatus.POSTED,
  JobStatus.BIDDING,
  JobStatus.MATCHED,
  JobStatus.IN_PROGRESS,
].join(',');

export default function MyJobsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('active');

  const { data, isLoading, error, refetch, isRefetching } = useMyJobs({
    status: activeTab === 'active' ? ACTIVE_STATUSES : JobStatus.COMPLETED,
  });

  const jobs = data?.data ?? [];

  return (
    <View style={styles.screen}>
      {/* Tabs */}
      <View style={styles.tabs}>
        {(['active', 'completed'] as Tab[]).map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'active' ? 'Active' : 'Completed'}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loadingList}>
          {[...Array(4)].map((_, i) => <ListItemSkeleton key={i} />)}
        </View>
      ) : error ? (
        <ErrorState message="Couldn't load your jobs" onRetry={refetch} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.colors.primary} />
          }
          renderItem={({ item }) => (
            <JobCard
              job={item}
              onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: item.id } })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="briefcase-outline"
              title={activeTab === 'active' ? 'No active jobs' : 'No completed jobs'}
              subtitle={
                activeTab === 'active'
                  ? 'Post a job from the Home tab to get started'
                  : 'Completed jobs will appear here'
              }
              ctaLabel={activeTab === 'active' ? 'Post a Job' : undefined}
              onCta={activeTab === 'active' ? () => router.push('/post-job') : undefined}
            />
          }
        />
      )}
    </View>
  );
}

function JobCard({ job, onPress }: { job: JobSummaryDto; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={styles.jobCard}>
      <View style={styles.jobCardRow}>
        <View style={styles.jobCardInfo}>
          <View style={styles.jobCardMeta}>
            <Text style={styles.jobCardCategory}>{job.category.name_en}</Text>
            <JobStatusBadge status={job.status} />
          </View>
          <Text style={styles.jobCardDesc} numberOfLines={2}>
            {job.description}
          </Text>
          <View style={styles.jobCardFooter}>
            {job.locality && (
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={12} color={theme.colors.text.secondary} />
                <Text style={styles.metaText}>{job.locality}</Text>
              </View>
            )}
            <Text style={styles.metaText}>
              {format(new Date(job.created_at), 'dd MMM')}
            </Text>
            {job.bid_count > 0 && (
              <Text style={styles.bidCount}>
                {job.bid_count} bid{job.bid_count !== 1 ? 's' : ''}
              </Text>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.colors.text.secondary} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: theme.colors.primary,
  },
  tabText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
  },
  tabTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },
  loadingList: {
    padding: theme.spacing.lg,
  },
  list: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    flexGrow: 1,
  },
  jobCard: {
    marginBottom: 0,
  },
  jobCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  jobCardInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  jobCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  jobCardCategory: {
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  jobCardDesc: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.sm * theme.typography.lineHeights.normal,
  },
  jobCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    flexWrap: 'wrap',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  bidCount: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.primary,
  },
});
