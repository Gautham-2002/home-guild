import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Button, Input } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';

interface Step1Form {
  name: string;
  city: string;
  years_experience: string;
  bio: string;
}

export default function Step1ProfileScreen() {
  const router = useRouter();
  const [form, setForm] = useState<Step1Form>({
    name: '',
    city: '',
    years_experience: '',
    bio: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Step1Form>>({});

  const validate = (): boolean => {
    const e: Partial<Step1Form> = {};
    if (!form.name.trim())           e.name = 'Full name is required';
    if (!form.city.trim())           e.city = 'City is required';
    if (!form.years_experience)      e.years_experience = 'Experience is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = async () => {
    if (!validate()) return;
    setIsLoading(true);

    try {
      await apiClient.post('/workers/profile', {
        name: form.name.trim(),
        city: form.city.trim(),
        years_experience: parseInt(form.years_experience, 10),
        bio: form.bio.trim() || undefined,
      });

      storage.set(StorageKeys.ONBOARDING_STEP, 1);
      router.push('/(onboarding)/step2-category');
    } catch (err) {
      console.warn('Step 1 failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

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
        <Text style={styles.stepLabel}>Step 1 of 7</Text>
        <Text style={styles.title}>Tell us about yourself</Text>
        <Text style={styles.subtitle}>
          Customers will see this information when reviewing your bids.
        </Text>

        <View style={styles.form}>
          <Input
            label="Full name *"
            value={form.name}
            onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
            placeholder="Ravi Kumar"
            error={errors.name}
            autoCapitalize="words"
          />
          <Input
            label="City *"
            value={form.city}
            onChangeText={(t) => setForm((f) => ({ ...f, city: t }))}
            placeholder="Hyderabad"
            error={errors.city}
            autoCapitalize="words"
          />
          <Input
            label="Years of experience *"
            value={form.years_experience}
            onChangeText={(t) => setForm((f) => ({ ...f, years_experience: t.replace(/\D/g, '') }))}
            placeholder="5"
            keyboardType="number-pad"
            error={errors.years_experience}
          />
          <Input
            label="Short bio (optional)"
            value={form.bio}
            onChangeText={(t) => setForm((f) => ({ ...f, bio: t }))}
            placeholder="I am a certified electrician with 5 years experience in residential and commercial wiring."
            multiline
            numberOfLines={3}
            maxLength={500}
            helper={`${form.bio.length}/500`}
          />
        </View>

        <Button
          label="Next: Select Skills →"
          onPress={handleNext}
          loading={isLoading}
          disabled={isLoading}
          fullWidth
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
  form: {
    gap: theme.spacing.md,
    flex: 1,
  },
});
