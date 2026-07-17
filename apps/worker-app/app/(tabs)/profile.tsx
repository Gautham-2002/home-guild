import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, Avatar, Divider, Card } from '@kaamwala/ui';
import { useLogout } from '@kaamwala/api-client';
import { useSocketStore } from '@kaamwala/api-client';

// TODO Week 9: fetch real worker profile from /workers/profile-me
// TODO Week 9: earnings screen (separate tab — Week 9 deliverable)

const MENU_ITEMS = [
  { icon: 'wallet-outline'            as const, label: 'Earnings',           route: null,      note: 'Week 9' },
  { icon: 'star-outline'              as const, label: 'My Reviews',          route: null,      note: 'Week 10' },
  { icon: 'settings-outline'          as const, label: 'Service Area & Rate', route: null,      note: '' },
  { icon: 'notifications-outline'     as const, label: 'Notifications',       route: null,      note: '' },
  { icon: 'help-circle-outline'       as const, label: 'Help & Support',       route: null,      note: '' },
  { icon: 'document-text-outline'     as const, label: 'Terms of Service',     route: null,      note: '' },
];

export default function WorkerProfileScreen() {
  const router = useRouter();
  const { mutate: logout, isPending } = useLogout();
  const disconnect = useSocketStore((s) => s.disconnect);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          logout(undefined, {
            onSettled: () => {
              disconnect();
              router.replace('/(auth)');
            },
          });
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile header */}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar size="lg" />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>Worker Profile</Text>
            <Text style={styles.profileRole}>KaamWala Worker</Text>
          </View>
          <Pressable style={styles.editButton}>
            <Ionicons name="pencil-outline" size={18} color={theme.colors.primary} />
          </Pressable>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>—</Text>
            <Text style={styles.statLabel}>Jobs Done</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>—</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>—</Text>
            <Text style={styles.statLabel}>Earnings</Text>
          </View>
        </View>
      </Card>

      {/* Menu */}
      <Card>
        {MENU_ITEMS.map((item, idx) => (
          <React.Fragment key={item.label}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              onPress={() => item.route && router.push(item.route as never)}
              disabled={!item.route}
            >
              <Ionicons name={item.icon} size={22} color={theme.colors.text.secondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
              {item.note ? (
                <Text style={styles.menuNote}>Week {item.note}</Text>
              ) : (
                <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
              )}
            </Pressable>
            {idx < MENU_ITEMS.length - 1 && <Divider style={{ marginVertical: 0 }} />}
          </React.Fragment>
        ))}
      </Card>

      {/* Logout */}
      <Pressable
        style={({ pressed }) => [styles.logoutButton, pressed && { opacity: 0.7 }]}
        onPress={handleLogout}
        disabled={isPending}
      >
        <Ionicons name="log-out-outline" size={20} color={theme.colors.error} />
        <Text style={styles.logoutText}>{isPending ? 'Logging out…' : 'Log Out'}</Text>
      </Pressable>

      <Text style={styles.version}>KaamWala Worker v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background.secondary },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  profileCard: { padding: theme.spacing.lg, gap: theme.spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  profileInfo: { flex: 1 },
  profileName: { fontSize: theme.typography.sizes.lg, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary },
  profileRole: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, marginTop: 2 },
  editButton: { padding: theme.spacing.sm },
  statsRow: { flexDirection: 'row', paddingTop: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  statLabel: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: theme.colors.border },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.md, gap: theme.spacing.md },
  menuItemPressed: { backgroundColor: theme.colors.background.secondary },
  menuLabel: { flex: 1, fontSize: theme.typography.sizes.base, color: theme.colors.text.primary },
  menuNote: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.disabled, fontStyle: 'italic' },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1.5, borderColor: theme.colors.error },
  logoutText: { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold, color: theme.colors.error },
  version: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.disabled, textAlign: 'center' },
});
