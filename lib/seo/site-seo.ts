import type { Metadata } from "next";
import { SITE_CONFIG } from "../config/site";
import { SITGURU_OFFICIAL_SOCIAL_LINKS } from "../chat/sitguru-social";
import { sitguruSocialPreview } from "./social-preview";
import { localPath, type DirectoryGuru, type LocalLocation, type LocalService } from "./local-care";

const origin = SITE_CONFIG.productionOrigin;
export const ORGANIZATION_ID = origin + "/#organization";
export const WEBSITE_ID = origin + "/#website";
export const MARKETPLACE_SERVICE_ID = origin + "/#pet-care-marketplace";

export const HOME_TITLE = "Local Pet Sitters & Dog Walkers Near You";
export const HOME_DESCRIPTION =
  "Find pet sitters, dog walkers, drop-ins, boarding and daycare in Bucks County, PA, New Jersey and beyond. Free to join SitGuru; book with PawReport updates.";

/** Canonical page metadata with independent, consistent social-card branding. */
export function publicPageMetadata(path: string, title: string, description: string): Metadata {
  const url = new URL(path, origin).href;
  return {
    title: { absolute: title + " | SitGuru" },
    description,
    alternates: { canonical: url },
    ...sitguruSocialPreview(url, description),
  };
}

/** Render this graph once on the homepage. */
export function homepageSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "SitGuru",
        alternateName: ["Sit Guru", "SitGuru Pet Care"],
        url: origin + "/",
        logo: origin + "/social-preview-brand-v1.png",
        description: "SitGuru is a free pet care marketplace that connects Pet Parents with trusted local Pet Gurus for dog walking, drop-in visits, pet sitting, boarding, and daycare. Book with real-time PawReport updates.",
        sameAs: SITGURU_OFFICIAL_SOCIAL_LINKS.map((social) => social.href),
        contactPoint: {
          "@type": "ContactPoint",
          email: SITE_CONFIG.supportEmail,
          contactType: "customer support",
        },
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "SitGuru",
        alternateName: ["Sit Guru", "SitGuru Pet Care"],
        url: origin + "/",
        publisher: { "@id": ORGANIZATION_ID },
        inLanguage: "en-US",
      },
      {
        "@type": "Service",
        "@id": MARKETPLACE_SERVICE_ID,
        name: "SitGuru Pet Care Marketplace",
        serviceType: "Pet Sitting and Dog Walking Marketplace",
        provider: { "@id": ORGANIZATION_ID },
        areaServed: [
          { "@type": "AdministrativeArea", name: "Bucks County, PA" },
          { "@type": "AdministrativeArea", name: "Quakertown, PA" },
          { "@type": "AdministrativeArea", name: "Doylestown, PA" },
          { "@type": "AdministrativeArea", name: "Philadelphia area, PA" },
          { "@type": "State", name: "Pennsylvania" },
          { "@type": "State", name: "New Jersey" },
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Pet Care Services",
          itemListElement: [
            "Dog Walking", "Drop-In Visits", "Pet Sitting", "Pet Boarding", "Day Care",
          ].map((name) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name },
          })),
        },
      },
    ],
  };
}

/** Escape opening HTML characters so dynamic profile text cannot terminate a script. */
export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

const localCopy: Record<LocalService["path"], { title: string; phrase: string; guidance: string }> = {
  "pet-care": {
    title: "Pet Care", phrase: "local pet care",
    guidance: "Compare services and discuss your pet’s routine, dates, coverage and pricing before booking.",
  },
  "pet-sitters": {
    title: "Pet Sitters", phrase: "pet sitters",
    guidance: "Ask about visit length, overnight arrangements, feeding routines and experience with your type of pet.",
  },
  "dog-walkers": {
    title: "Dog Walkers", phrase: "dog walkers",
    guidance: "Ask about walk length, leash routines, weather plans and whether individual or group walks are offered.",
  },
  "dog-boarding": {
    title: "Dog Boarding", phrase: "dog boarding",
    guidance: "Discuss sleeping arrangements, other animals in the home, supervision and any vaccination requirements.",
  },
  "drop-in-visits": {
    title: "Pet Drop-In Visits", phrase: "pet drop-in visits",
    guidance: "Discuss feeding, bathroom breaks, litter care, playtime, visit length and any special instructions.",
  },
  "doggy-daycare": {
    title: "Doggy Daycare", phrase: "doggy daycare",
    guidance: "Ask about drop-off and pickup times, supervision, rest breaks and whether the setting suits your dog.",
  },
};

export function localCareTitle(service: LocalService, location: LocalLocation) {
  return localCopy[service.path].title + " in " + location.name;
}

export function localCareGuidance(service: LocalService) {
  return localCopy[service.path].guidance;
}

export function buildLocalCareMetadata(
  service: LocalService,
  location: LocalLocation,
  matchingGurus: readonly DirectoryGuru[],
): Metadata {
  const description = matchingGurus.length
    ? `Explore ${localCopy[service.path].phrase} in ${location.name}. Compare independent Pet Gurus, services and availability. Free to join SitGuru.`
    : `Explore ${localCopy[service.path].phrase} in ${location.name}. No matching published profiles yet; search nearby or check back as SitGuru grows.`;
  return {
    ...publicPageMetadata(localPath(service, location), localCareTitle(service, location), description),
    robots: { index: matchingGurus.length > 0, follow: true },
  };
}

/** Schema mirrors the eligible profiles shown on the page, not invented inventory. */
export function buildLocalCareSchema(
  service: LocalService,
  location: LocalLocation,
  matchingGurus: readonly DirectoryGuru[],
) {
  if (matchingGurus.length === 0) return null;
  const url = origin + localPath(service, location);
  const title = localCareTitle(service, location);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url + "#webpage",
        name: title,
        url,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": MARKETPLACE_SERVICE_ID },
        breadcrumb: { "@id": url + "#breadcrumb" },
        mainEntity: { "@id": url + "#gurus" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": url + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
          { "@type": "ListItem", position: 2, name: "Local pet care", item: origin + "/pet-care" },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      },
      {
        "@type": "ItemList",
        "@id": url + "#gurus",
        numberOfItems: matchingGurus.length,
        itemListElement: matchingGurus.map((guru, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: guru.name,
          url: origin + "/guru/" + guru.slug,
        })),
      },
    ],
  };
}

export const PRIORITY_MARKET_SLUGS = [
  "bucks-county-pa", "quakertown-pa", "doylestown-pa", "perkasie-pa",
  "sellersville-pa", "philadelphia-pa", "lehigh-valley-pa",
] as const;
