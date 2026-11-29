import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppFonts } from '@/constants/fonts';
import { loadPublicLifeWithPets, type MobileGalleryItem } from '@/lib/data/guru-gallery';

type LifeWithPetsSectionProps = {
  name: string;
  slug?: string | null;
  guruId?: string | null;
  isDark: boolean;
};

function GalleryVideo({ uri, label }: { uri: string; label: string }) {
  const [playing, setPlaying] = useState(false);
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <View style={styles.videoFrame}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls={playing}
      />
      {playing ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => {
            player.play();
            setPlaying(true);
          }}
          style={styles.watch}
        >
          <Text style={styles.watchLabel}>▶  Watch video</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function LifeWithPetsSection({
  name,
  slug,
  guruId,
  isDark,
}: LifeWithPetsSectionProps) {
  const [items, setItems] = useState<MobileGalleryItem[]>([]);
  const [active, setActive] = useState<MobileGalleryItem | null>(null);
  const palette = isDark
    ? { card: '#0D2B20', border: '#2D6548', text: '#F8FFFB', muted: '#D7E7DC' }
    : { card: '#FFFFFF', border: '#D7EBE0', text: '#10261C', muted: '#465349' };

  useEffect(() => {
    let mounted = true;
    if (!slug && !guruId) return undefined;
    loadPublicLifeWithPets({ slug, guruId })
      .then((result) => {
        if (mounted) setItems(result.items.filter((item) => item.playbackUrl));
      })
      .catch(() => {
        if (mounted) setItems([]);
      });
    return () => {
      mounted = false;
    };
  }, [guruId, slug]);

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.title, { color: palette.text }]}>Life with Pets</Text>
      <Text style={[styles.copy, { color: palette.muted }]}>
        Get to know {name} and their love for animals.
      </Text>
      {items.length ? (
        <View style={styles.grid}>
          {items.map((item, index) => (
            <View key={item.id} style={styles.tile}>
              {item.mediaKind === 'video' ? (
                <GalleryVideo uri={item.playbackUrl} label={item.caption || `Watch video ${index + 1}`} />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.caption || `Open photo ${index + 1} full screen`}
                  onPress={() => setActive(item)}
                >
                  <Image
                    accessibilityLabel={item.caption || `${name} photo ${index + 1}. Opens full screen without cropping.`}
                    alt={item.caption || `${name} photo ${index + 1}`}
                    resizeMode="contain"
                    source={{ uri: item.playbackUrl }}
                    style={styles.photo}
                  />
                </Pressable>
              )}
              {item.caption ? <Text style={[styles.caption, { color: palette.text }]}>{item.caption}</Text> : null}
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.copy, { color: palette.muted }]}>
          Photos and videos will show here after {name} adds them and SitGuru approves them.
        </Text>
      )}
      <Modal visible={Boolean(active)} animationType="fade" onRequestClose={() => setActive(null)}>
        <View style={styles.modal}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close photo" onPress={() => setActive(null)} style={styles.close}>
            <Text style={styles.closeLabel}>Close</Text>
          </Pressable>
          {active ? (
            <Image
              accessibilityLabel={active.caption || `${name} full photo`}
              alt={active.caption || `${name} full photo`}
              resizeMode="contain"
              source={{ uri: active.playbackUrl }}
              style={styles.fullPhoto}
            />
          ) : null}
          {active?.caption ? <Text style={styles.modalCaption}>{active.caption}</Text> : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  title: {
    fontFamily: AppFonts.extraBold,
    fontSize: 22,
  },
  copy: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    gap: 6,
    maxWidth: '48%',
    width: '48%',
  },
  photo: {
    backgroundColor: '#F8FAF9',
    borderRadius: 16,
    height: 150,
    width: '100%',
  },
  videoFrame: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  video: {
    backgroundColor: '#08140F',
    height: 150,
    width: '100%',
  },
  watch: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.72)',
    borderRadius: 999,
    bottom: 8,
    justifyContent: 'center',
    left: 8,
    minHeight: 44,
    paddingHorizontal: 10,
    position: 'absolute',
    right: 8,
  },
  watchLabel: {
    color: '#FFFFFF',
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  caption: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  modal: {
    backgroundColor: '#08140F',
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  close: {
    alignSelf: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    marginBottom: 12,
    minHeight: 48,
    minWidth: 88,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  closeLabel: {
    color: '#10261C',
    fontFamily: AppFonts.extraBold,
    textAlign: 'center',
  },
  fullPhoto: {
    height: '75%',
    width: '100%',
  },
  modalCaption: {
    color: '#FFFFFF',
    fontFamily: AppFonts.medium,
    marginTop: 12,
  },
});
