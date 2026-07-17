import React from 'react';
import type { ViewStyle } from 'react-native';
import { View, Text, StyleSheet } from 'react-native';
import { JobStatus, KycStatus } from '@kaamwala/shared-types';

import type { StatusKey } from '../tokens/theme';
import { theme } from '../tokens/theme';

// ── Job status badge ──────────────────────────────────────────────────────────

const STATUS_LABELS: Record<JobStatus, string> = {
  [JobStatus.POSTED]:      'Posted',
  [JobStatus.BIDDING]:     'Bidding',
  [JobStatus.MATCHED]:     'Matched',
  [JobStatus.IN_PROGRESS]: 'In Progress',
  [JobStatus.COMPLETED]:   'Completed',
  [JobStatus.DISPUTED]:    'Disputed',
  [JobStatus.CANCELLED]:   'Cancelled',
  [JobStatus.EXPIRED]:     'Expired',
};

interface JobStatusBadgeProps {
  status: JobStatus;
  style?: ViewStyle;
}

export function JobStatusBadge({ status, style }: JobStatusBadgeProps) {
  const key = status as unknown as StatusKey;
  const colors = theme.colors.status[key] ?? { bg: '#F3F4F6', text: '#6B7280' };
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text style={[styles.label, { color: colors.text }]}>
        {STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

// ── KYC status badge ──────────────────────────────────────────────────────────

const KYC_LABELS: Record<KycStatus, string> = {
  [KycStatus.PENDING]:   'KYC Pending',
  [KycStatus.IN_REVIEW]: 'KYC In Review',
  [KycStatus.APPROVED]:  'KYC Verified',
  [KycStatus.REJECTED]:  'KYC Rejected',
};

interface KycBadgeProps {
  status: KycStatus;
  style?: ViewStyle;
}

export function KycBadge({ status, style }: KycBadgeProps) {
  const colors = theme.colors.kycStatus[status];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text style={[styles.label, { color: colors.text }]}>
        {KYC_LABELS[status]}
      </Text>
    </View>
  );
}

// ── Generic badge ─────────────────────────────────────────────────────────────

interface BadgeProps {
  label: string;
  bg?: string;
  color?: string;
  style?: ViewStyle;
}

export function Badge({
  label,
  bg = theme.colors.background.tertiary,
  color = theme.colors.text.secondary,
  style,
}: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
    borderRadius: theme.radii.full,
    alignSelf: 'flex-start',
  } as ViewStyle,
  label: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.semibold,
  },
});
