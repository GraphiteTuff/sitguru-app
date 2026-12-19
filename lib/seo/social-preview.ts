import type { Metadata } from "next";

const title = "SitGuru | Your Free Pet Care Marketplace";
const images = [{
  url: "https://www.sitguru.com/social-preview-brand-v1.png",
  width: 512,
  height: 512,
  type: "image/png",
  alt: "SitGuru logo — black dog and white cat on a green background",
}];

/** Social sharing only; leave the page title, content and custom previews unchanged. */
export function sitguruSocialPreview(url: string, description: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      title,
      description,
      url,
      siteName: "SitGuru.com",
      images,
      locale: "en_US",
      type: "website",
    },
    twitter: { card: "summary", title, description, images },
  };
}
