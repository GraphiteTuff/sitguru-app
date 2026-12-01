import { useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from "react-native";
import { SITGURU_BRAND_GREEN } from "@/constants/native-permissions";
import PLACEHOLDER from "../../assets/images/sitguru-logo-light.png";

export type MobileGallerySlide = {
  id: string;
  url: string;
  caption?: string;
};

type GuruPhotoCarouselProps = {
  slides: MobileGallerySlide[];
  name: string;
  height?: number;
};

export default function GuruPhotoCarousel({
  slides,
  name,
  height = 280,
}: GuruPhotoCarouselProps) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [frameWidth, setFrameWidth] = useState(0);
  const usable = useMemo(
    () => slides.filter((slide) => slide.url && !failed[slide.id]),
    [slides, failed],
  );
  const listRef = useRef<FlatList<MobileGallerySlide>>(null);

  function onViewableItemsChanged({
    viewableItems,
  }: {
    viewableItems: ViewToken[];
  }) {
    const next = viewableItems[0]?.index;
    if (typeof next === "number") setIndex(next);
  }

  if (!usable.length) {
    return (
      <View style={[styles.stage, { height }]}>
        <Image
          accessibilityLabel={`${name} photo unavailable`}
          alt=""
          resizeMode="contain"
          source={PLACEHOLDER}
          style={styles.placeholder}
        />
        <Text style={styles.srOnly}>{name.trim().slice(0, 1).toUpperCase() || "G"}</Text>
      </View>
    );
  }

  return (
    <View
      style={[styles.stage, { height }]}
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        if (nextWidth > 0 && nextWidth !== frameWidth) setFrameWidth(nextWidth);
      }}
    >
      <FlatList
        ref={listRef}
        data={usable}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 60 }}
        getItemLayout={(_, itemIndex) => ({
          length: frameWidth,
          offset: frameWidth * itemIndex,
          index: itemIndex,
        })}
        renderItem={({ item, index: itemIndex }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name} photo ${itemIndex + 1}`}
            onPress={() => setLightbox(true)}
            style={{ width: frameWidth || "100%", height }}
          >
            <Image
              source={{ uri: item.url }}
              alt=""
              resizeMode="contain"
              style={styles.image}
              onError={() => setFailed((current) => ({ ...current, [item.id]: true }))}
            />
          </Pressable>
        )}
      />
      {usable.length > 1 ? (
        <View style={styles.dots}>
          {usable.map((slide, dotIndex) => (
            <View
              key={slide.id}
              style={[styles.dot, dotIndex === index ? styles.dotActive : null]}
            />
          ))}
        </View>
      ) : null}

      <Modal visible={lightbox} transparent animationType="fade" onRequestClose={() => setLightbox(false)}>
        <View style={styles.lightbox}>
          <Pressable onPress={() => setLightbox(false)} style={styles.close}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
          <Image
            source={{ uri: usable[index]?.url }}
            alt={usable[index]?.caption || `${name} photo ${index + 1}`}
            resizeMode="contain"
            style={styles.lightboxImage}
          />
          <Text style={styles.counter}>
            {index + 1} of {usable.length}
          </Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: "100%",
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
    backgroundColor: "transparent",
  },
  placeholder: {
    width: "46%",
    height: "46%",
    alignSelf: "center",
  },
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
  },
  initialsWrap: {
    alignSelf: "center",
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  initials: {
    fontSize: 32,
    fontWeight: "900",
    color: SITGURU_BRAND_GREEN,
  },
  dots: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  dotActive: {
    backgroundColor: "#0D5C3A",
    borderColor: "#0D5C3A",
  },
  lightbox: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.92)",
    justifyContent: "center",
    padding: 16,
  },
  lightboxImage: {
    width: "100%",
    height: "70%",
  },
  close: {
    alignSelf: "flex-end",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
  },
  closeText: {
    fontWeight: "900",
    color: "#0F172A",
  },
  counter: {
    marginTop: 12,
    textAlign: "center",
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
