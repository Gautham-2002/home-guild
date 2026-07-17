import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { theme, Button } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';
import { MAX_PORTFOLIO_PHOTOS } from '@kaamwala/shared-constants';

interface UploadedPhoto {
  uri: string;
  s3Key?: string;
  uploading: boolean;
  error?: boolean;
}

export default function Step5PortfolioScreen() {
  const router = useRouter();
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const pickPhoto = async () => {
    if (photos.length >= MAX_PORTFOLIO_PHOTOS) {
      Alert.alert('Limit reached', `Maximum ${MAX_PORTFOLIO_PHOTOS} photos allowed.`);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (result.canceled || !result.assets[0]) return;

    const uri = result.assets[0].uri;
    const idx = photos.length;

    setPhotos((prev) => [...prev, { uri, uploading: true }]);
    await uploadPhoto(uri, idx);
  };

  const uploadPhoto = async (uri: string, idx: number) => {
    try {
      // Step 1: Get presigned S3 URL
      const { data: presignedResponse } = await apiClient.post<{
        data: { upload_url: string; s3_key: string };
      }>('/media/presigned-url', {
        file_type: 'portfolio_photo',
        content_type: 'image/jpeg',
      });
      const { upload_url, s3_key } = presignedResponse.data;

      // Step 2: Upload directly to S3 (no bandwidth cost to our API)
      const blob = await fetch(uri).then((r) => r.blob());
      await fetch(upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        body: blob,
      });

      // Step 3: Confirm with API (triggers thumbnail generation)
      await apiClient.post('/media/confirm', { s3_key });

      setPhotos((prev) =>
        prev.map((p, i) =>
          i === idx ? { ...p, uploading: false, s3Key: s3_key } : p,
        ),
      );
    } catch {
      setPhotos((prev) =>
        prev.map((p, i) =>
          i === idx ? { ...p, uploading: false, error: true } : p,
        ),
      );
    }
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleNext = async () => {
    const pendingUploads = photos.filter((p) => p.uploading);
    if (pendingUploads.length > 0) {
      Alert.alert('Uploading', 'Please wait for all photos to finish uploading.');
      return;
    }

    setIsSaving(true);
    try {
      storage.set(StorageKeys.ONBOARDING_STEP, 5);
      router.push('/(onboarding)/step6-availability');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = () => {
    storage.set(StorageKeys.ONBOARDING_STEP, 5);
    router.push('/(onboarding)/step6-availability');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.stepLabel}>Step 5 of 7</Text>
      <Text style={styles.title}>Add portfolio photos</Text>
      <Text style={styles.subtitle}>
        Show customers your past work. Photos significantly increase bid acceptance rates.
      </Text>

      {/* Photo grid */}
      <FlatList
        data={[...photos, photos.length < MAX_PORTFOLIO_PHOTOS ? { isAdd: true } : null].filter(Boolean) as (UploadedPhoto | { isAdd: true })[]}
        keyExtractor={(_, i) => String(i)}
        numColumns={3}
        columnWrapperStyle={styles.photoRow}
        contentContainerStyle={styles.photoGrid}
        renderItem={({ item, index }) => {
          if ('isAdd' in item) {
            return (
              <Pressable
                style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.7 }]}
                onPress={pickPhoto}
              >
                <Text style={styles.addIcon}>+</Text>
                <Text style={styles.addText}>Add Photo</Text>
              </Pressable>
            );
          }

          return (
            <View style={styles.photoThumb}>
              <Image source={{ uri: item.uri }} style={styles.photo} />
              {item.uploading && (
                <View style={styles.uploadingOverlay}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
              {item.error && (
                <View style={styles.errorOverlay}>
                  <Text style={styles.errorOverlayText}>!</Text>
                </View>
              )}
              {!item.uploading && (
                <Pressable style={styles.removeButton} onPress={() => removePhoto(photos.indexOf(item))}>
                  <Text style={styles.removeIcon}>✕</Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />

      <View style={styles.footer}>
        <Button
          label="Skip for Now"
          onPress={handleSkip}
          variant="ghost"
          style={{ flex: 1 }}
        />
        <Button
          label={`Next (${photos.filter((p) => p.s3Key).length} photos) →`}
          onPress={handleNext}
          loading={isSaving}
          disabled={isSaving}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const THUMB_SIZE = 104;
const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.lg, gap: theme.spacing.md, backgroundColor: theme.colors.background.secondary },
  stepLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  title: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  photoGrid: { gap: theme.spacing.sm },
  photoRow: { gap: theme.spacing.sm },
  addButton: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: theme.radii.lg,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: theme.colors.primaryLight,
  },
  addIcon: { fontSize: 28, color: theme.colors.primary, fontWeight: theme.typography.weights.bold },
  addText: { fontSize: theme.typography.sizes.xs, color: theme.colors.primary, fontWeight: theme.typography.weights.medium },
  photoThumb: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: theme.radii.lg, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  uploadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  errorOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(220,38,38,0.6)', alignItems: 'center', justifyContent: 'center' },
  errorOverlayText: { color: '#fff', fontSize: 24, fontWeight: theme.typography.weights.bold },
  removeButton: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  removeIcon: { color: '#fff', fontSize: 12, fontWeight: theme.typography.weights.bold },
  footer: { flexDirection: 'row', gap: theme.spacing.md, marginTop: 'auto' },
});
