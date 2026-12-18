import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import SitGuruLoadingIndicator from '@/components/mobile/SitGuruLoadingIndicator';

import RoleGate from '@/components/RoleGate';
import SitGuruScreen from '@/components/SitGuruScreen';
import { AppFonts } from '@/constants/fonts';
import { useAuth } from '@/hooks/useAuth';
import {
  deleteLifeWithPetsItem,
  loadOwnerLifeWithPets,
  reorderLifeWithPets,
  updateLifeWithPetsItem,
  uploadLifeWithPetsMedia,
  type MobileGalleryItem,
  type MobileGalleryLimits,
} from '@/lib/data/guru-gallery';

function PreviewVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });
  return <VideoView player={player} style={styles.preview} contentFit="contain" nativeControls />;
}

export default function GuruLifeGalleryScreen() {
  return (
    <RoleGate requiredRole="guru" title="Life with Pets">
      <GuruLifeGalleryEditor />
    </RoleGate>
  );
}

function GuruLifeGalleryEditor() {
  const { user } = useAuth();
  const [items, setItems] = useState<MobileGalleryItem[]>([]);
  const [limits, setLimits] = useState<MobileGalleryLimits>({
    photos: { used: 0, max: 20 },
    videos: { used: 0, max: 5 },
  });
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const applyGallery = useCallback((result: Awaited<ReturnType<typeof loadOwnerLifeWithPets>>) => {
    if (result.error) throw new Error(result.error);
    setItems(result.items);
    setLimits(result.limits);
    setCaptions(Object.fromEntries(result.items.map((item) => [item.id, item.caption || ''])));
  }, []);

  const load = useCallback(async () => {
    applyGallery(await loadOwnerLifeWithPets());
  }, [applyGallery]);

  useEffect(() => {
    let mounted = true;
    loadOwnerLifeWithPets()
      .then((result) => {
        if (mounted) applyGallery(result);
      })
      .catch((loadError) => {
        if (mounted) setError(loadError instanceof Error ? loadError.message : 'Gallery unavailable.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [applyGallery, user?.id]);

  async function pick(kind: 'photo' | 'video', source: 'library' | 'camera' = 'library') {
    setError('');
    setMessage('');
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Camera access is required to take a gallery photo.');
        return;
      }
    } else {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Photo library access is required to add Life with Pets media.');
        return;
      }
    }
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.9,
          allowsEditing: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: kind === 'video' ? ['videos'] : ['images'],
          quality: 0.9,
          allowsEditing: false,
          allowsMultipleSelection: kind === 'photo',
          selectionLimit: kind === 'photo' ? 10 : 1,
        });
    const assets = result.assets || [];
    if (result.canceled || !assets.length) return;
    setBusy(true);
    try {
      for (const asset of assets) {
        await uploadLifeWithPetsMedia({
          localUri: asset.uri,
          mimeType: asset.mimeType,
          fileName: asset.fileName,
        });
      }
      await load();
      setMessage('Uploaded. Pet Parents see it after SitGuru approves it.');
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function saveCaption(item: MobileGalleryItem) {
    setBusy(true);
    setError('');
    try {
      await updateLifeWithPetsItem(item.id, { caption: captions[item.id] || '' });
      await load();
      setMessage('Caption saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Caption was not saved.');
    } finally {
      setBusy(false);
    }
  }

  async function makeCover(item: MobileGalleryItem) {
    setBusy(true);
    setError('');
    try {
      await updateLifeWithPetsItem(item.id, { isCover: true });
      await load();
      setMessage('Cover photo updated.');
    } catch (coverError) {
      setError(coverError instanceof Error ? coverError.message : 'Cover was not updated.');
    } finally {
      setBusy(false);
    }
  }

  async function move(item: MobileGalleryItem, direction: -1 | 1) {
    const index = items.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const ordered = [...items];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);
    setBusy(true);
    try {
      const next = await reorderLifeWithPets(ordered.map((entry) => entry.id));
      setItems(next);
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : 'Order was not saved.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: MobileGalleryItem) {
    setBusy(true);
    setError('');
    try {
      await deleteLifeWithPetsItem(item.id);
      await load();
      setMessage('Deleted from your gallery.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SitGuruScreen>
      <ScrollView contentContainerStyle={styles.page}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/guru-dashboard')} style={styles.back}>
          <Text style={styles.backLabel}>Dashboard</Text>
        </Pressable>
        <Text style={styles.kicker}>GURU DASHBOARD</Text>
        <Text style={styles.title}>Life with Pets</Text>
        <Text style={styles.copy}>
          Add up to {limits.photos.max} photos and {limits.videos.max} videos. Your profile photo stays separate. A featured photo leads the public gallery. Only approved media appears publicly.
        </Text>
        <Text style={styles.counts}>
          {limits.photos.used} of {limits.photos.max} photos · {limits.videos.used}/{limits.videos.max} videos
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={busy || limits.photos.used >= limits.photos.max}
            onPress={() => pick('photo', 'library')}
            style={styles.primary}
          >
            <Text style={styles.primaryLabel}>{busy ? 'Working...' : 'Add Photo'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy || limits.photos.used >= limits.photos.max}
            onPress={() => pick('photo', 'camera')}
            style={styles.secondary}
          >
            <Text style={styles.secondaryLabel}>Camera</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => pick('video')} style={styles.secondary}>
            <Text style={styles.secondaryLabel}>Add video</Text>
          </Pressable>
        </View>
        {message ? <Text style={styles.success}>{message}</Text> : null}
        {error ? <Text style={styles.failure}>{error}</Text> : null}
        {loading ? <SitGuruLoadingIndicator color="#0D5C3A" /> : null}
        {items.map((item, index) => (
          <View key={item.id} style={styles.card}>
            {item.mediaKind === 'video' && item.playbackUrl ? (
              <PreviewVideo uri={item.playbackUrl} />
            ) : item.playbackUrl ? (
              <Image alt={item.caption || 'Gallery preview'} resizeMode="contain" source={{ uri: item.playbackUrl }} style={styles.preview} />
            ) : (
              <View style={styles.preview} />
            )}
            <Text style={styles.status}>
              {item.mediaKind} · {item.status || 'pending'}
              {item.isCover ? ' · featured' : ''}
            </Text>
            {item.moderationNote ? <Text style={styles.note}>SitGuru feedback: {item.moderationNote}</Text> : null}
            <TextInput
              accessibilityLabel="Caption"
              maxLength={180}
              multiline
              onChangeText={(value) => setCaptions((current) => ({ ...current, [item.id]: value }))}
              style={styles.input}
              value={captions[item.id] || ''}
            />
            <View style={styles.row}>
              <Pressable accessibilityRole="button" onPress={() => saveCaption(item)} style={styles.smallPrimary}>
                <Text style={styles.primaryLabel}>Save caption</Text>
              </Pressable>
              {item.mediaKind === 'photo' && !item.isCover ? (
                <Pressable accessibilityRole="button" onPress={() => makeCover(item)} style={styles.smallSecondary}>
                  <Text style={styles.secondaryLabel}>Set featured</Text>
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" disabled={index === 0} onPress={() => move(item, -1)} style={styles.smallSecondary}>
                <Text style={styles.secondaryLabel}>Up</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={index === items.length - 1} onPress={() => move(item, 1)} style={styles.smallSecondary}>
                <Text style={styles.secondaryLabel}>Down</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => remove(item)} style={styles.danger}>
                <Text style={styles.dangerLabel}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SitGuruScreen>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 12,
    padding: 16,
    paddingBottom: 120,
  },
  back: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
  },
  backLabel: {
    color: '#0D5C3A',
    fontFamily: AppFonts.bold,
  },
  kicker: {
    color: '#0D5C3A',
    fontFamily: AppFonts.extraBold,
    fontSize: 12,
    letterSpacing: 1,
  },
  title: {
    color: '#10261C',
    fontFamily: AppFonts.extraBold,
    fontSize: 32,
  },
  copy: {
    color: '#465349',
    fontFamily: AppFonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  counts: {
    color: '#10261C',
    fontFamily: AppFonts.bold,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  primary: {
    backgroundColor: '#0D5C3A',
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
  },
  primaryLabel: {
    color: '#FFFFFF',
    fontFamily: AppFonts.extraBold,
    textAlign: 'center',
  },
  secondary: {
    borderColor: '#B7D8C6',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
  },
  secondaryLabel: {
    color: '#0D5C3A',
    fontFamily: AppFonts.extraBold,
    textAlign: 'center',
  },
  success: {
    backgroundColor: '#E7F6EE',
    borderRadius: 16,
    color: '#0D5C3A',
    fontFamily: AppFonts.bold,
    padding: 12,
  },
  failure: {
    backgroundColor: '#FDECEC',
    borderRadius: 16,
    color: '#9F1239',
    fontFamily: AppFonts.bold,
    padding: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D7EBE0',
    borderRadius: 22,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  preview: {
    backgroundColor: '#F8FAF9',
    borderRadius: 16,
    height: 180,
    width: '100%',
  },
  status: {
    color: '#10261C',
    fontFamily: AppFonts.bold,
    textTransform: 'uppercase',
  },
  note: {
    color: '#465349',
    fontFamily: AppFonts.medium,
  },
  input: {
    borderColor: '#D7EBE0',
    borderRadius: 16,
    borderWidth: 1,
    color: '#10261C',
    fontFamily: AppFonts.medium,
    minHeight: 64,
    padding: 10,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallPrimary: {
    backgroundColor: '#0D5C3A',
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  smallSecondary: {
    borderColor: '#B7D8C6',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  danger: {
    borderColor: '#FECACA',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  dangerLabel: {
    color: '#9F1239',
    fontFamily: AppFonts.extraBold,
  },
});
