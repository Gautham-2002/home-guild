import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { theme, Button, Card } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';
import { DEFAULT_SERVICE_RADIUS_KM } from '@kaamwala/shared-constants';

// TODO Week 4: add interactive map (react-native-maps) to visualise radius

export default function Step3AreaScreen() {
  const router = useRouter();
  const [location, setLocation] = useState<{ lat: number; lng: number; city: string } | null>(null);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_SERVICE_RADIUS_KM);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location required',
          'Please enable location access to set your service area.',
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const [place] = await Location.reverseGeocodeAsync(pos.coords);
      setLocation({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        city: place?.city ?? place?.district ?? 'Your area',
      });
    } catch {
      Alert.alert('Error', 'Could not detect location. Please try again.');
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, []);

  const handleNext = async () => {
    if (!location) {
      Alert.alert('Location required', 'Please allow location access to set your service area.');
      return;
    }
    setIsSaving(true);
    try {
      await apiClient.patch('/workers/location', {
        lat: location.lat,
        lng: location.lng,
        service_radius_km: radiusKm,
      });
      storage.set(StorageKeys.ONBOARDING_STEP, 3);
      router.push('/(onboarding)/step4-kyc');
    } catch {
      Alert.alert('Error', 'Could not save your location. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.stepLabel}>Step 3 of 7</Text>
      <Text style={styles.title}>Where do you work?</Text>
      <Text style={styles.subtitle}>
        Jobs within your service radius will appear in your feed.
      </Text>

      {/* Location detection */}
      <Card style={styles.locationCard}>
        {isLocating ? (
          <View style={styles.locatingRow}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={styles.locatingText}>Detecting your location…</Text>
          </View>
        ) : location ? (
          <View>
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.locationCity}>{location.city}</Text>
            <Text style={styles.locationCoords}>
              {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
            </Text>
          </View>
        ) : (
          <Button
            label="Detect My Location"
            onPress={fetchLocation}
            variant="ghost"
            fullWidth
          />
        )}
      </Card>

      {/* Radius slider */}
      <View style={styles.sliderSection}>
        <View style={styles.sliderHeader}>
          <Text style={styles.sliderLabel}>Service radius</Text>
          <Text style={styles.sliderValue}>{radiusKm} km</Text>
        </View>
        <Text style={styles.sliderHint}>
          You will see jobs within {radiusKm} km of your location
        </Text>
        {/* Note: @react-native-community/slider needed — install with: npx expo install @react-native-community/slider */}
        {/* Placeholder until installed */}
        <View style={styles.sliderPlaceholder}>
          <Text style={styles.sliderPlaceholderText}>
            Slider component — install @react-native-community/slider
          </Text>
          <View style={styles.radiusButtons}>
            {[5, 10, 15, 20, 25].map((r) => (
              <View
                key={r}
                style={[styles.radiusChip, radiusKm === r && styles.radiusChipActive]}
              >
                <Text
                  onPress={() => setRadiusKm(r)}
                  style={[styles.radiusText, radiusKm === r && styles.radiusTextActive]}
                >
                  {r} km
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Button
        label="Next: KYC Verification →"
        onPress={handleNext}
        loading={isSaving}
        disabled={isSaving || !location}
        fullWidth
        style={{ marginTop: 'auto' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
  },
  stepLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  title: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  locationCard: { padding: theme.spacing.lg },
  locatingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  locatingText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  locationIcon: { fontSize: 32, marginBottom: theme.spacing.xs },
  locationCity: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  locationCoords: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary, marginTop: 2 },
  sliderSection: { gap: theme.spacing.sm },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sliderLabel: { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary },
  sliderValue: { fontSize: theme.typography.sizes.xl, fontWeight: theme.typography.weights.bold, color: theme.colors.primary },
  sliderHint: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.secondary },
  sliderPlaceholder: { gap: theme.spacing.sm },
  sliderPlaceholderText: { fontSize: theme.typography.sizes.xs, color: theme.colors.text.disabled, textAlign: 'center' },
  radiusButtons: { flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' },
  radiusChip: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderRadius: theme.radii.full, borderWidth: 1.5, borderColor: theme.colors.border },
  radiusChipActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
  radiusText: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  radiusTextActive: { color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
});
