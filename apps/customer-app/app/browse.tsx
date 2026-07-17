import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, Avatar, StarRating, KycBadge, Card, EmptyState, ErrorState, ListItemSkeleton } from '@kaamwala/ui';
import { useBrowseWorkers } from '@kaamwala/api-client';
import type { WorkerPublicDto } from '@kaamwala/shared-types';
import { KycStatus } from '@kaamwala/shared-types';

// TODO Week 5: add category filter chips + city filter

export default function BrowseScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const { data, isLoading, error, refetch } = useBrowseWorkers({ is_available: true });

  const workers = data?.data ?? [];
  const filtered = search.trim()
    ? workers.filter(
        (w) =>
          w.name?.toLowerCase().includes(search.toLowerCase()) ||
          w.city?.toLowerCase().includes(search.toLowerCase()),
      )
    : workers;

  return (
    <View style={styles.screen}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={theme.colors.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search workers by name or city…"
          placeholderTextColor={theme.colors.text.disabled}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={theme.colors.text.secondary} />
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingList}>
          {[...Array(5)].map((_, i) => <ListItemSkeleton key={i} />)}
        </View>
      ) : error ? (
        <ErrorState message="Couldn't load workers" onRetry={refetch} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <WorkerCard
              worker={item}
              onPress={() =>
                router.push({ pathname: '/workers/[id]', params: { id: item.id } })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No workers found"
              subtitle="Try adjusting your search or check back later"
            />
          }
        />
      )}
    </View>
  );
}

function WorkerCard({
  worker,
  onPress,
}: {
  worker: WorkerPublicDto;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={styles.workerCard}>
      <View style={styles.workerRow}>
        <Avatar name={worker.name ?? undefined} size="lg" />
        <View style={styles.workerInfo}>
          <View style={styles.workerNameRow}>
            <Text style={styles.workerName}>{worker.name ?? 'Worker'}</Text>
            {worker.kyc_status === KycStatus.APPROVED && (
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.secondary} />
            )}
          </View>
          {worker.city && (
            <Text style={styles.workerCity}>📍 {worker.city}</Text>
          )}
          <View style={styles.workerStats}>
            <StarRating value={worker.avg_rating ?? 0} size={14} showCount count={worker.total_reviews} />
            <Text style={styles.workerJobs}>
              {worker.total_jobs_completed} jobs done
            </Text>
          </View>
          {worker.categories.length > 0 && (
            <Text style={styles.workerCategories} numberOfLines={1}>
              {worker.categories.map((c) => c.name_en).join(' · ')}
            </Text>
          )}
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    margin: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    height: 44,
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.radii.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
  },
  loadingList: {
    padding: theme.spacing.lg,
  },
  list: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    flexGrow: 1,
  },
  workerCard: {},
  workerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  workerInfo: {
    flex: 1,
    gap: 4,
  },
  workerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  workerName: {
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  workerCity: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  workerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  workerJobs: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  workerCategories: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.medium,
  },
});
