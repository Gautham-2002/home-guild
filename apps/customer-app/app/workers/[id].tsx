import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, Avatar, StarRating, KycBadge, Button, Card, ErrorState } from '@kaamwala/ui';
import { useWorkerProfile } from '@kaamwala/api-client';
import { KycStatus } from '@kaamwala/shared-types';

// TODO Week 5: portfolio photo grid, full reviews list

export default function WorkerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: worker, isLoading, error, refetch } = useWorkerProfile(id ?? '');

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !worker) {
    return <ErrorState message="Couldn't load worker profile" onRetry={refetch} />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Avatar name={worker.name ?? undefined} size="xl" />
        <Text style={styles.name}>{worker.name ?? 'Worker'}</Text>

        <View style={styles.badges}>
          {worker.kyc_status === KycStatus.APPROVED && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.secondary} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          )}
          {worker.is_available && (
            <View style={styles.availableBadge}>
              <View style={styles.dot} />
              <Text style={styles.availableText}>Available now</Text>
            </View>
          )}
        </View>

        <StarRating value={worker.avg_rating ?? 0} size={20} showCount count={worker.total_reviews} />
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{worker.total_jobs_completed}</Text>
          <Text style={styles.statLabel}>Jobs done</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{worker.years_experience ?? '—'}</Text>
          <Text style={styles.statLabel}>Years exp.</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{worker.city ?? '—'}</Text>
          <Text style={styles.statLabel}>Location</Text>
        </View>
      </View>

      {/* Bio */}
      {worker.bio && (
        <Card>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{worker.bio}</Text>
        </Card>
      )}

      {/* Categories */}
      {worker.categories.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>Services offered</Text>
          <View style={styles.categoryChips}>
            {worker.categories.map((cat) => (
              <View key={cat.id} style={styles.chip}>
                <Text style={styles.chipText}>{cat.name_en}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Portfolio photos placeholder */}
      {worker.portfolio_photos.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>Portfolio ({worker.portfolio_photos.length} photos)</Text>
          <Text style={styles.portfolioPlaceholder}>
            {/* TODO Week 5: render photo grid */}
            Photo grid coming in Week 5
          </Text>
        </Card>
      )}

      {/* CTA */}
      <Button
        label="Post a Job for This Worker"
        onPress={() => router.push('/post-job')}
        fullWidth
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.secondary },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.lg },
  name: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  badges: { flexDirection: 'row', gap: theme.spacing.md },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: theme.typography.sizes.sm, color: theme.colors.secondary, fontWeight: theme.typography.weights.medium },
  availableBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.secondary },
  availableText: { fontSize: theme.typography.sizes.sm, color: theme.colors.secondary },
  statsRow: { flexDirection: 'row', backgroundColor: theme.colors.background.primary, borderRadius: theme.radii.lg, padding: theme.spacing.md, ...theme.shadows.sm },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  statLabel: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: theme.colors.border },
  sectionTitle: { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary, marginBottom: theme.spacing.sm },
  bio: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, lineHeight: theme.typography.sizes.sm * theme.typography.lineHeights.normal },
  categoryChips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.full, backgroundColor: theme.colors.primaryLight },
  chipText: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.medium },
  portfolioPlaceholder: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
});
