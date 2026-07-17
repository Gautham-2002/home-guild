import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, JobStatusBadge, Card, EmptyState, ErrorState, CardSkeleton } from '@kaamwala/ui';
import { useMyJobs } from '@kaamwala/api-client';
import type { JobSummaryDto } from '@kaamwala/shared-types';
import { JobStatus } from '@kaamwala/shared-types';

// ── Category grid config ──────────────────────────────────────────────────────

const CATEGORIES = [
  { slug: 'plumbing',    icon: 'water-outline' as const,       label: 'Plumbing',    emoji: '🪠' },
  { slug: 'electrical',  icon: 'flash-outline' as const,       label: 'Electrical',  emoji: '⚡' },
  { slug: 'carpentry',   icon: 'construct-outline' as const,   label: 'Carpentry',   emoji: '🪚' },
  { slug: 'cleaning',    icon: 'sparkles-outline' as const,    label: 'Cleaning',    emoji: '🧹' },
  { slug: 'painting',    icon: 'color-palette-outline' as const, label: 'Painting',  emoji: '🎨' },
  { slug: 'appliance',   icon: 'settings-outline' as const,    label: 'Appliance',   emoji: '🔧' },
  { slug: 'moving',      icon: 'cube-outline' as const,        label: 'Moving',      emoji: '📦' },
  { slug: 'pest-control',icon: 'bug-outline' as const,         label: 'Pest Control',emoji: '🐛' },
];

// ── Home screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch } = useMyJobs({ status: 'active', limit: 3 });

  const activeJobs = data?.data ?? [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Greeting */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Good morning 👋</Text>
        <Text style={styles.tagline}>What do you need help with today?</Text>
      </View>

      {/* Active job banner */}
      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState message="Couldn't load your jobs" onRetry={refetch} style={{ height: 120 }} />
      ) : activeJobs.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your active jobs</Text>
          {activeJobs.map((job) => (
            <ActiveJobBanner
              key={job.id}
              job={job}
              onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: job.id } })}
            />
          ))}
        </View>
      ) : null}

      {/* Category grid */}
      <Text style={styles.sectionTitle}>Book a service</Text>
      <View style={styles.grid}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.slug}
            style={({ pressed }) => [styles.categoryCard, pressed && { opacity: 0.8 }]}
            onPress={() =>
              router.push({
                pathname: '/post-job',
                params: { category_slug: cat.slug },
              })
            }
          >
            <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
            <Text style={styles.categoryLabel}>{cat.label}</Text>
          </Pressable>
        ))}

        {/* Other / custom */}
        <Pressable
          style={({ pressed }) => [styles.categoryCard, pressed && { opacity: 0.8 }]}
          onPress={() => router.push('/post-job')}
        >
          <Text style={styles.categoryEmoji}>➕</Text>
          <Text style={styles.categoryLabel}>Other</Text>
        </Pressable>
      </View>

      {/* Browse workers CTA */}
      <Card style={styles.browseCard} onPress={() => router.push('/browse')}>
        <View style={styles.browseRow}>
          <View>
            <Text style={styles.browseTitle}>Find a worker directly</Text>
            <Text style={styles.browseSubtitle}>Browse profiles, ratings, and rates</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
        </View>
      </Card>
    </ScrollView>
  );
}

// ── Active job banner sub-component ──────────────────────────────────────────

function ActiveJobBanner({ job, onPress }: { job: JobSummaryDto; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={styles.activeBanner}>
      <View style={styles.activeBannerRow}>
        <View style={styles.activeBannerInfo}>
          <JobStatusBadge status={job.status} />
          <Text style={styles.activeBannerCategory} numberOfLines={1}>
            {job.category.name_en}
          </Text>
          <Text style={styles.activeBannerDesc} numberOfLines={2}>
            {job.description}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.colors.text.secondary} />
      </View>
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
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.md,
  },
  header: {
    paddingBottom: theme.spacing.sm,
  },
  greeting: {
    fontSize: theme.typography.sizes['2xl'],
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  tagline: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing.xs,
  },
  section: {
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  categoryCard: {
    width: '22%',
    aspectRatio: 1,
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    ...theme.shadows.sm,
  },
  categoryEmoji: {
    fontSize: 28,
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  activeBanner: {
    marginBottom: theme.spacing.xs,
  },
  activeBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  activeBannerInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  activeBannerCategory: {
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  activeBannerDesc: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
  },
  browseCard: {
    marginTop: theme.spacing.sm,
  },
  browseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  browseTitle: {
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  browseSubtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
});
