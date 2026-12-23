export const MEMBER_STUDIO_PATH = "/social-studio";
export const MAX_VIDEO_BYTES = 3_500_000;
export const BASE_SCOPES = ["user.info.basic", "user.info.stats", "video.list", "video.upload"] as const;
export const PRIVACY_OPTIONS = ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"] as const;
export type Mode = "sandbox" | "production";
export type Draft = { id: string; caption: string; planned_for: string | null; created_at: string };
export type Video = { id: string; title: string; view_count: number; like_count: number; comment_count: number; share_count: number };
export type Profile = { display_name: string; follower_count: number; following_count: number; likes_count: number; video_count: number };
export type Creator = { creator_nickname: string; privacy_level_options: string[]; comment_disabled: boolean; duet_disabled: boolean; stitch_disabled: boolean; max_video_post_duration_sec: number };
export type StudioData = { mode: Mode | null; enabled: boolean; connected: boolean; linked: boolean; scopes: string[]; profile: Profile | null; videos: Video[]; creator: Creator | null; drafts: Draft[]; warning?: string };
export function scopesFor(direct: boolean) { return [...BASE_SCOPES, ...(direct ? ["video.publish"] : [])]; }
export function validDraft(caption: unknown, plannedFor: unknown): { caption: string; planned_for: string | null } {
  if (typeof caption !== "string" || !caption.trim() || caption.length > 2200) throw new Error("Enter a caption or idea up to 2,200 characters.");
  if (plannedFor !== null && (typeof plannedFor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(plannedFor) || !Number.isFinite(Date.parse(plannedFor)) || new Date(plannedFor).toISOString().slice(0,10) !== plannedFor)) throw new Error("Choose a valid planning date.");
  return {caption: caption.trim(), planned_for: plannedFor as string | null};
}
/** Commercial disclosure is off unless the member turns it on and picks Your brand and/or Branded content. */
export function commercialDisclosureReady(disclose: boolean, ownBusiness: boolean, branded: boolean) {
  if (!disclose) return ownBusiness === false && branded === false;
  return ownBusiness === true || branded === true;
}
export function reconcileBrandedForPrivacy(privacy: string, branded: boolean) {
  return privacy === "SELF_ONLY" ? false : branded;
}
export function canDirectPost(mode: Mode, creator: Creator, privacy: string, consent: boolean, seconds: number, branded: boolean, ownBusiness: boolean, discloseCommercial = false) {
  return consent && Number.isFinite(seconds) && seconds > 0 && seconds <= creator.max_video_post_duration_sec &&
    (PRIVACY_OPTIONS as readonly string[]).includes(privacy) && creator.privacy_level_options.includes(privacy) &&
    (mode === "production" || privacy === "SELF_ONLY") && !(branded && privacy === "SELF_ONLY") &&
    commercialDisclosureReady(discloseCommercial, ownBusiness, branded);
}

/** Read movie header duration from ISO BMFF; reject absent/truncated metadata. */
export function mp4Duration(bytes: Uint8Array): number {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  function find(start:number,end:number,type:string):[number,number]|null {
    for(let offset=start;offset+8<=end;) {
      let size=data.getUint32(offset),header=8;
      if(size===1) {if(offset+16>end)return null;const extended=data.getBigUint64(offset+8);if(extended>BigInt(Number.MAX_SAFE_INTEGER))return null;size=Number(extended);header=16;}
      if(size===0)size=end-offset;
      if(size<header||offset+size>end)return null;
      if(String.fromCharCode(...bytes.subarray(offset+4,offset+8))===type)return [offset+header,offset+size];
      offset+=size;
    }
    return null;
  }
  const moov=find(0,bytes.length,"moov");if(!moov)throw new Error("Missing video metadata.");
  const mvhd=find(...moov,"mvhd");if(!mvhd)throw new Error("Missing video duration.");
  const [p,end]=mvhd; const version=bytes[p];
  if(version!==0&&version!==1)throw new Error("Unsupported video metadata.");
  const scaleOffset=p+(version===1?20:12);
  if(scaleOffset+(version===1?12:8)>end)throw new Error("Invalid video metadata.");
  const scale=data.getUint32(scaleOffset),duration=version===1?Number(data.getBigUint64(scaleOffset+4)):data.getUint32(scaleOffset+4);
  if(!scale||!duration||!Number.isSafeInteger(duration))throw new Error("Invalid video duration.");
  return duration/scale;
}
