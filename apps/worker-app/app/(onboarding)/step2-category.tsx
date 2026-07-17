import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Button } from '@kaamwala/ui';
import { useCategories, apiClient, storage, StorageKeys } from '@kaamwala/api-client';

const CATEGORY_ICONS: Record<string, string> = {
  plumbing:    '🪠',
  electrical:  '⚡',
  carpentry:   '🪚',
  cleaning:    '🧹',
  painting:    '🎨',
  appliance:   '🔧',
  moving:      '📦',
  'pest-control': '🐛',
};

export default function Step2CategoryScreen() {
  const router = useRouter();
  const { data: categories = [], isLoading } = useCategories();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hourlyRate, setHourlyRate] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const toggleCategory = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleNext = async () => {
    if (selectedIds.length === 0) {
      Alert.alert('Select a skill', 'Please select at least one service category.');
      return;
    }
    if (!hourlyRate || parseInt(hourlyRate, 10) < 50) {
      Alert.alert('Set your rate', 'Please enter your hourly rate (minimum ₹50).');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient.post('/workers/categories', {
        category_ids: selectedIds,
        hourly_rate: parseInt(hourlyRate, 10),
      });
      storage.set(StorageKeys.ONBOARDING_STEP, 2);
      router.push('/(onboarding)/step3-area');
    } catch (err) {
      Alert.alert('Error', 'Could not save your skills. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.stepLabel}>Step 2 of 7</Text>
      <Text style={styles.title}>What services do you offer?</Text>
      <Text style={styles.subtitle}>Select all that apply — you can add more later</Text>

      {isLoading ? (
        <Text style={styles.loading}>Loading categories…</Text>
      ) : (
        <View style={styles.grid}>
          {categories.map((cat) => {
            const isSelected = selectedIds.includes(cat.id);
            return (
              <Pressable
                key={cat.id}
                style={({ pressed }) => [
                  styles.categoryCard,
                  isSelected && styles.categoryCardSelected,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => toggleCategory(cat.id)}
              >
                <Text style={styles.categoryEmoji}>
                  {CATEGORY_ICONS[cat.slug] ?? '🔨'}
                </Text>
                <Text
                  style={[
                    styles.categoryName,
                    isSelected && styles.categoryNameSelected,
                  ]}
                >
                  {cat.name_en}
                </Text>
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Hourly rate */}
      <View style={styles.rateSection}>
        <Text style={styles.rateLabel}>Your hourly rate *</Text>
        <Text style={styles.rateHint}>
          Average for skilled workers in Hyderabad: ₹300–₹600/hr
        </Text>
        <View style={styles.rateRow}>
          <Text style={styles.rupeeSign}>₹</Text>
          <TextInput
            style={styles.rateInput}
            value={hourlyRate}
            onChangeText={(t) => setHourlyRate(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            placeholder="400"
            maxLength={5}
          />
          <Text style={styles.perHour}>/hour</Text>
        </View>
      </View>

      <Button
        label={`Next: Service Area → (${selectedIds.length} selected)`}
        onPress={handleNext}
        loading={isSaving}
        disabled={isSaving || selectedIds.length === 0}
        fullWidth
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  stepLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },
  title: {
    fontSize: theme.typography.sizes['2xl'],
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  subtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.sm,
  },
  loading: {
    color: theme.colors.text.secondary,
    textAlign: 'center',
    paddingVertical: theme.spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  categoryCard: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: theme.radii.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    ...theme.shadows.sm,
  },
  categoryCardSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  categoryEmoji: { fontSize: 28 },
  categoryName: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  categoryNameSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },
  checkmark: {
    position: 'absolute',
    top: 6,
    right: 8,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.bold,
    fontSize: 14,
  },
  rateSection: {
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  rateLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  rateHint: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  rupeeSign: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },
  rateInput: {
    fontSize: theme.typography.sizes['2xl'],
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
    minWidth: 80,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.primary,
    paddingBottom: 4,
  },
  perHour: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.secondary,
  },
});
