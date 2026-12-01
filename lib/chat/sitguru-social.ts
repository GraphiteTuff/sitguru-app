/**
 * Official SitGuru social destinations. LinkedIn uses a Company Page URL.
 */

export const SITGURU_OFFICIAL_HANDLE = "@SitGuruOfficial";

export type SitGuruSocialPlatform = {
  id: "instagram" | "facebook" | "tiktok" | "x" | "youtube" | "linkedin";
  label: string;
  href: string;
  handle?: string;
};

export const SITGURU_OFFICIAL_SOCIAL_LINKS: readonly SitGuruSocialPlatform[] = [
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/SitGuruOfficial",
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/sitgurupetcare/",
    handle: "@sitgurupetcare",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "https://www.tiktok.com/@SitGuruOfficial",
  },
  {
    id: "x",
    label: "X",
    href: "https://x.com/SitGuruOfficial",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@SitGuruOfficial",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/146968607/",
    handle: "SitGuru",
  },
] as const;
