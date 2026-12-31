import type { Metadata } from "next";
import { SITE_CONFIG } from "../config/site";
import { ORGANIZATION_ID, WEBSITE_ID, MARKETPLACE_SERVICE_ID, publicPageMetadata } from "../seo/site-seo";
import { SITGURU_IDENTITY, TRUST_FRAMEWORK } from "./identity";

export const ABOUT_URL = SITE_CONFIG.productionOrigin + "/about";
export const ABOUT_TITLE = "About SitGuru: Pet Care Marketplace & Community";
export const ABOUT_DESCRIPTION = "SitGuru connects pet parents with independent pet sitters, dog walkers and local pet care businesses. Join our pet care marketplace for free.";
export const ABOUT_SOCIAL_TITLE = "SitGuru: Built on Trust. Driven by Community.";

export function aboutMetadata(): Metadata {
  const base = publicPageMetadata("/about", "About Our Pet Care Marketplace & Community", ABOUT_DESCRIPTION);
  return {
    ...base,
    title: { absolute: ABOUT_TITLE },
    openGraph: { ...base.openGraph, title: ABOUT_SOCIAL_TITLE },
    twitter: { ...base.twitter, title: ABOUT_SOCIAL_TITLE },
  };
}

/** One canonical About page; TRUST is a visible page section, not a duplicate page. */
export function aboutSchema() {
  const trustId = ABOUT_URL + "#trust-framework";
  const breadcrumbId = ABOUT_URL + "#breadcrumb";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": ABOUT_URL + "#webpage",
        url: ABOUT_URL,
        name: ABOUT_TITLE,
        description: ABOUT_DESCRIPTION,
        inLanguage: "en-US",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": ORGANIZATION_ID },
        about: [{ "@id": ORGANIZATION_ID }, { "@id": MARKETPLACE_SERVICE_ID }],
        breadcrumb: { "@id": breadcrumbId },
        hasPart: { "@id": trustId },
      },
      {
        "@type": "WebPageElement",
        "@id": trustId,
        url: trustId,
        name: "The SitGuru TRUST Framework",
        description: SITGURU_IDENTITY.tagline + " " + TRUST_FRAMEWORK.map(p => p.title + ": " + p.description).join(" "),
        isPartOf: { "@id": ABOUT_URL + "#webpage" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.productionOrigin + "/" },
          { "@type": "ListItem", position: 2, name: "About SitGuru", item: ABOUT_URL },
        ],
      },
    ],
  };
}
