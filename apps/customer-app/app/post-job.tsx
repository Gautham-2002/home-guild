import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { theme, Button, Input, Divider } from '@kaamwala/ui';
import { usePostJob, useCategories } from '@kaamwala/api-client';
import { Urgency } from '@kaamwala/shared-types';
import type { PostJobParams } from '@kaamwala/api-client';
import * as Location from 'expo-location';

// TODO Week 5: add photo picker (expo-image-picker), category picker, budget range inputs

export default function PostJobScreen() {
  const router = useRouter();
  const { category_slug } = useLocalSearchParams<{ category_slug?: string }>();
  const { data: categories } = useCategories();
  const { mutate: postJob, isPending } = usePostJob();

  const [form, setForm] = useState<Omit<PostJobParams, 'photos'>>({
    category_id: '',
    description: '',
    urgency: Urgency.FLEXIBLE,
    address_text: '',
    locality: '',
    pincode: '',
    lat: 0,
    lng: 0,
    budget_min: null,
    budget_max: null,
  });

  // Pre-select category if navigated from category card
  useEffect(() => {
    if (category_slug && categories) {
      const cat = categories.find((c) => c.slug === category_slug);
      if (cat) setForm((f) => ({ ...f, category_id: cat.id }));
    }
  }, [category_slug, categories]);

  // Fetch location on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setForm((f) => ({
        ...f,
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      }));

      const [place] = await Location.reverseGeocodeAsync(loc.coords);
      if (place) {
        setForm((f) => ({
          ...f,
          locality: place.sublocality ?? place.district ?? place.city ?? '',
          pincode: place.postalCode ?? '',
          address_text: [place.street, place.sublocality, place.city].filter(Boolean).join(', '),
        }));
      }
    })();
  }, []);

  const handleSubmit = () => {
    if (form.description.trim().length < 20) {
      Alert.alert('Too short', 'Please describe your problem in at least 20 characters.');
      return;
    }
    if (!form.lat || !form.lng) {
      Alert.alert('Location required', 'Please allow location access to post a job.');
      return;
    }
    if (!form.category_id) {
      Alert.alert('Category required', 'Please select a service category.');
      return;
    }

    postJob(
      { ...form, photos: [] },
      {
        onSuccess: (job) => {
          router.replace({ pathname: '/jobs/[id]', params: { id: job.id } });
        },
      },
    );
  };

  const selectedCategory = categories?.find((c) => c.id === form.category_id);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Category */}
        <View style={styles.field}>
          <Text style={styles.label}>Service category</Text>
          <Text style={styles.placeholder}>
            {selectedCategory ? selectedCategory.name_en : 'Loading categories…'}
          </Text>
          {/* TODO Week 5: Replace with CategoryPicker component */}
        </View>

        <Divider />

        {/* Description */}
        <Input
          label="Describe the problem"
          value={form.description}
          onChangeText={(text) => setForm((f) => ({ ...f, description: text }))}
          multiline
          numberOfLines={5}
          maxLength={1000}
          placeholder="e.g. Kitchen tap is leaking at the base, water dripping continuously since this morning"
          helper={`${form.description.length}/1000 — be specific so workers can bid accurately`}
        />

        {/* Urgency */}
        <View style={styles.field}>
          <Text style={styles.label}>When do you need this done?</Text>
          <View style={styles.urgencyRow}>
            {Object.values(Urgency).map((u) => (
              <View
                key={u}
                style={[styles.urgencyChip, form.urgency === u && styles.urgencyChipSelected]}
              >
                <Text
                  onPress={() => setForm((f) => ({ ...f, urgency: u }))}
                  style={[styles.urgencyText, form.urgency === u && styles.urgencyTextSelected]}
                >
                  {urgencyLabel(u)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Location */}
        <Input
          label="Location"
          value={form.address_text}
          onChangeText={(text) => setForm((f) => ({ ...f, address_text: text }))}
          placeholder="Your address (auto-detected)"
          helper={form.lat ? `📍 ${form.locality}, ${form.pincode}` : 'Detecting location…'}
        />

        {/* Budget (optional) */}
        <View style={styles.field}>
          <Text style={styles.label}>Budget (optional)</Text>
          <View style={styles.budgetRow}>
            <Input
              value={form.budget_min ? String(form.budget_min) : ''}
              onChangeText={(t) =>
                setForm((f) => ({ ...f, budget_min: t ? parseInt(t, 10) : null }))
              }
              placeholder="Min ₹"
              keyboardType="number-pad"
              style={{ flex: 1 }}
            />
            <Text style={styles.budgetDash}>–</Text>
            <Input
              value={form.budget_max ? String(form.budget_max) : ''}
              onChangeText={(t) =>
                setForm((f) => ({ ...f, budget_max: t ? parseInt(t, 10) : null }))
              }
              placeholder="Max ₹"
              keyboardType="number-pad"
              style={{ flex: 1 }}
            />
          </View>
        </View>

        {/* Submit */}
        <Button
          label="Post Job"
          onPress={handleSubmit}
          loading={isPending}
          disabled={isPending}
          fullWidth
          style={{ marginTop: theme.spacing.md }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function urgencyLabel(u: Urgency): string {
  const map: Record<Urgency, string> = {
    [Urgency.ASAP]:      'ASAP',
    [Urgency.TODAY]:     'Today',
    [Urgency.THIS_WEEK]: 'This week',
    [Urgency.FLEXIBLE]:  'Flexible',
  };
  return map[u];
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  field: {
    gap: theme.spacing.xs,
  },
  label: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },
  placeholder: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.secondary,
    paddingVertical: theme.spacing.sm,
  },
  urgencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  urgencyChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
  },
  urgencyChipSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  urgencyText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
  },
  urgencyTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  budgetDash: {
    fontSize: theme.typography.sizes.lg,
    color: theme.colors.text.secondary,
  },
});
