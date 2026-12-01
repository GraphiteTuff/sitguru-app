import type { GalleryKind, GalleryStatus } from "@/lib/guru-gallery/policy";

export type GalleryItem = {
  id: string;
  guruId: string;
  userId: string;
  mediaKind: GalleryKind;
  caption: string;
  mimeType: string;
  fileName: string | null;
  fileSize: number;
  sortOrder: number;
  isCover: boolean;
  status: GalleryStatus;
  moderationNote: string;
  moderatedAt: string | null;
  createdAt: string;
  playbackUrl: string;
};

export type PublicGalleryItem = {
  id: string;
  mediaKind: GalleryKind;
  caption: string;
  isCover: boolean;
  sortOrder: number;
  playbackUrl: string;
  mimeType: string;
};

export type OwnerGalleryResponse = {
  items: GalleryItem[];
  limits: {
    photos: { used: number; max: number };
    videos: { used: number; max: number };
  };
};
