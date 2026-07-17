import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, Badge, Card, EmptyState, ErrorState, ListItemSkeleton } from '@kaamwala/ui';
import { useWorkerMyBids } from '@kaamwala/api-client';
import type { BidDto } from '@kaamwala/shared-types';
import { BidStatus } from '@kaamwala/shared-types';
import { format } from 'date-fns';

const BID_STATUS_CONFIG: Record<BidStatus, { label: string; bg: string; color: string }> = {
  [BidStatus.PENDING]:   { label: 'Pending',   bg: '#FEF9C3', color: '#854D0E' },
  [BidStatus.ACCEPTED]:  { label: 'Accepted',  bg: '#D1FAE5', color: '#065F46' },
  [BidStatus.REJECTED]:  { label: 'Rejected',  bg: '#FEE2E2', color: '#991B1B' },
  [BidStatus.WITHDRAWN]: { label: 'Withdrawn', bg: '#F3F4F6', color: '#6B7280' },
};

export default function MyBidsScreen() {
  const router = useRouter();
  const { data: bids = [], isLoading, error, refetch, isRefetching } = useWorkerMyBids();

  if (isLoading) {
    return (
      <View style={styles.loadingList}>
        {[...Array(4)].map((_, i) => <ListItemSkeleton key={i} />)}
      </View>
    );
  }

  if (error) {
    return <ErrorState message="Couldn't load your bids" onRetry={refetch} />;
  }

  return (
    <FlatList
      data={bids}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      style={styles.screen}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={theme.colors.secondary}
        />
      }
      renderItem={({ item }) => (
        <BidItem
          bid={item}
          onPress={() => {/* Navigate to job detail */}}
        />
      )}
      ListEmptyComponent={
        <EmptyState
          icon="pricetag-outline"
          title="No bids yet"
          subtitle="Jobs you bid on will appear here"
        />
      }
    />
  );
}

function BidItem({ bid, onPress }: { bid: BidDto; onPress: () => void }) {
  const statusConfig = BID_STATUS_CONFIG[bid.status];
  return (
    <Card onPress={onPress} style={styles.bidCard}>
      <View style={styles.bidRow}>
        <View style={styles.bidInfo}>
          <View style={styles.bidMeta}>
            <Text style={styles.bidAmount}>₹{bid.amount}</Text>
            <Badge label={statusConfig.label} bg={statusConfig.bg} color={statusConfig.color} />
          </View>
          {bid.note && (
            <Text style={styles.bidNote} numberOfLines={2}>{bid.note}</Text>
          )}
          <Text style={styles.bidDate}>{format(new Date(bid.created_at), 'dd MMM, h:mm a')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={theme.colors.text.secondary} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.secondary },
  loadingList: { padding: theme.spacing.lg },
  list: { padding: theme.spacing.md, gap: theme.spacing.sm, flexGrow: 1 },
  bidCard: {},
  bidRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  bidInfo: { flex: 1, gap: theme.spacing.xs },
  bidMeta: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  bidAmount: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  bidNote: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  bidDate: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary },
});
