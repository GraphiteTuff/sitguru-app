import { sitguruApiFetch } from '@/lib/data/api';
import { supabase } from '@/lib/supabase';

export const MAX_GALLERY_PHOTOS = 10;
export const MAX_GALLERY_VIDEOS = 5;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export type MobileGalleryKind = 'photo' | 'video';
export type MobileGalleryStatus = 'pending' | 'approved' | 'rejected';

export type MobileGalleryItem = {
  id: string;
  mediaKind: MobileGalleryKind;
  caption: string;
  isCover: boolean;
  sortOrder: number;
  playbackUrl: string;
  mimeType: string;
  status?: MobileGalleryStatus;
  moderationNote?: string;
};

export type MobileGalleryLimits = {
  photos: { used: number; max: number };
  videos: { used: number; max: number };
};

type GalleryPayload = {
  items?: MobileGalleryItem[];
  limits?: MobileGalleryLimits;
  error?: string;
};

function mimeFromName(fileName: string, fallback: string) {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'mov') return 'video/quicktime';
  if (extension === 'webm') return 'video/webm';
  if (extension === 'mp4') return 'video/mp4';
  return fallback;
}

export async function loadPublicLifeWithPets(input: { slug?: string | null; guruId?: string | null }) {
  const slug = input.slug?.trim();
  const guruId = input.guruId?.trim();
  const path = slug
    ? `/api/public/guru-gallery?slug=${encodeURIComponent(slug)}`
    : `/api/public/guru-gallery?guruId=${encodeURIComponent(guruId || '')}`;
  const result = await sitguruApiFetch<GalleryPayload>(path, {
    auth: false,
    cache: 'no-store',
  });
  return {
    items: result.data?.items || [],
    error: result.error,
  };
}

export async function loadOwnerLifeWithPets() {
  const result = await sitguruApiFetch<GalleryPayload>('/api/guru/gallery', {
    cache: 'no-store',
  });
  return {
    items: result.data?.items || [],
    limits: result.data?.limits || {
      photos: { used: 0, max: MAX_GALLERY_PHOTOS },
      videos: { used: 0, max: MAX_GALLERY_VIDEOS },
    },
    error: result.error,
  };
}

export async function uploadLifeWithPetsMedia(input: {
  localUri: string;
  mimeType?: string | null;
  fileName?: string | null;
  caption?: string;
}) {
  const response = await fetch(input.localUri);
  if (!response.ok) throw new Error('Unable to read that photo or video from your device.');
  const bytes = await response.arrayBuffer();
  const mimeType = mimeFromName(input.fileName || input.localUri, input.mimeType || '');
  const ticket = await sitguruApiFetch<{ bucket?: string; path?: string; token?: string; error?: string }>(
    '/api/guru/gallery/upload-url',
    {
      method: 'POST',
      cache: 'no-store',
      body: {
        mimeType,
        fileSize: bytes.byteLength,
        fileName: input.fileName || 'gallery',
      },
    },
  );
  if (ticket.error || !ticket.data?.bucket || !ticket.data.path || !ticket.data.token) {
    throw new Error(ticket.error || ticket.data?.error || 'We could not start that upload.');
  }
  const uploaded = await supabase.storage
    .from(ticket.data.bucket)
    .uploadToSignedUrl(ticket.data.path, ticket.data.token, bytes, {
      contentType: mimeType,
      upsert: false,
    });
  if (uploaded.error) throw new Error(uploaded.error.message);
  const saved = await sitguruApiFetch('/api/guru/gallery', {
    method: 'POST',
    cache: 'no-store',
    body: { storagePath: ticket.data.path, caption: input.caption || '' },
  });
  if (saved.error) throw new Error(saved.error);
}

export async function updateLifeWithPetsItem(id: string, patch: { caption?: string; isCover?: boolean }) {
  const result = await sitguruApiFetch(`/api/guru/gallery/${id}`, {
    method: 'PATCH',
    cache: 'no-store',
    body: patch,
  });
  if (result.error) throw new Error(result.error);
}

export async function deleteLifeWithPetsItem(id: string) {
  const result = await sitguruApiFetch(`/api/guru/gallery/${id}`, {
    method: 'DELETE',
    cache: 'no-store',
  });
  if (result.error) throw new Error(result.error);
}

export async function reorderLifeWithPets(orderedIds: string[]) {
  const result = await sitguruApiFetch<GalleryPayload>('/api/guru/gallery/order', {
    method: 'POST',
    cache: 'no-store',
    body: { orderedIds },
  });
  if (result.error) throw new Error(result.error);
  return result.data?.items || [];
}
