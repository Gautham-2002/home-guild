import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Button, Card } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SLOTS = [
  { key: 'morning',   label: 'Morning',   time: '6am – 12pm',  icon: '🌅' },
  { key: 'afternoon', label: 'Afternoon', time: '12pm – 6pm',  icon: '☀️' },
  { key: 'evening',   label: 'Evening',   time: '6pm – 10pm',  icon: '🌆' },
];

export default function Step6AvailabilityScreen() {
  const router = useRouter();
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [selectedSlots, setSelectedSlots] = useState<string[]>(['morning', 'afternoon']);
  const [isSaving, setIsSaving] = useState(false);

  const toggleDay  = (d: string) => setSelectedDays((p)  => p.includes(d) ? p.filter((x) => x !== d) : [...p, d]);
  const toggleSlot = (s: string) => setSelectedSlots((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]);

  const handleNext = async () => {
    if (selectedDays.length === 0)  { Alert.alert('Select days',  'Please select at least one working day.');  return; }
    if (selectedSlots.length === 0) { Alert.alert('Select hours', 'Please select at least one time slot.'); return; }

    setIsSaving(true);
    try {
      await apiClient.patch('/workers/availability-schedule', {
        working_days: selectedDays,
        working_slots: selectedSlots,
      });
      storage.set(StorageKeys.ONBOARDING_STEP, 6);
      router.push('/(onboarding)/step7-payout');
    } catch {
      Alert.alert('Error', 'Could not save your availability. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.stepLabel}>Step 6 of 7</Text>
      <Text style={styles.title}>When are you available?</Text>
      <Text style={styles.subtitle}>Customers will see your available hours when browsing workers.</Text>

      {/* Days selector */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Working days</Text>
        <View style={styles.daysRow}>
          {DAYS.map((day) => (
            <Pressable
              key={day}
              style={[styles.dayChip, selectedDays.includes(day) && styles.dayChipActive]}
              onPress={() => toggleDay(day)}
            >
              <Text style={[styles.dayText, selectedDays.includes(day) && styles.dayTextActive]}>
                {day}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Time slots */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Working hours</Text>
        <View style={styles.slotsGrid}>
          {SLOTS.map((slot) => {
            const selected = selectedSlots.includes(slot.key);
            return (
              <Pressable
                key={slot.key}
                style={[styles.slotCard, selected && styles.slotCardActive]}
                onPress={() => toggleSlot(slot.key)}
              >
                <Text style={styles.slotIcon}>{slot.icon}</Text>
                <Text style={[styles.slotLabel, selected && styles.slotLabelActive]}>{slot.label}</Text>
                <Text style={styles.slotTime}>{slot.time}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <View style={{ flex: 1 }} />

      <Button
        label="Next: Payout Setup →"
        onPress={handleNext}
        loading={isSaving}
        disabled={isSaving}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.lg, gap: theme.spacing.md, backgroundColor: theme.colors.background.secondary },
  stepLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  title: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  section: { gap: theme.spacing.md, padding: theme.spacing.lg },
  sectionTitle: { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  dayChip: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderRadius: theme.radii.full, borderWidth: 1.5, borderColor: theme.colors.border },
  dayChipActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
  dayText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  dayTextActive: { color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  slotsGrid: { flexDirection: 'row', gap: theme.spacing.sm },
  slotCard: { flex: 1, alignItems: 'center', paddingVertical: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1.5, borderColor: theme.colors.border, gap: 4 },
  slotCardActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
  slotIcon: { fontSize: 28 },
  slotLabel: { fontSize: theme.typography.sizes.sm, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.secondary },
  slotLabelActive: { color: theme.colors.primary },
  slotTime: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary },
});
