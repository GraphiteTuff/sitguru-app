import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITE_CONFIG } from "../config/site";
import { SITGURU_OFFICIAL_SOCIAL_LINKS } from "../chat/sitguru-social";
import { LOCAL_LOCATIONS, LOCAL_SERVICES, localGurus, indexableLocalPages, type DirectoryGuru } from "./local-care";
import {
  ORGANIZATION_ID, WEBSITE_ID, MARKETPLACE_SERVICE_ID, HOME_TITLE, HOME_DESCRIPTION,
  homepageSchema, serializeJsonLd, publicPageMetadata, buildLocalCareMetadata,
  buildLocalCareSchema, localCareGuidance,
} from "./site-seo";

const origin = SITE_CONFIG.productionOrigin;
const service = LOCAL_SERVICES.find(s => s.path === "dog-walkers")!;
const location = LOCAL_LOCATIONS.find(l => l.slug === "quakertown-pa")!;
const directory: DirectoryGuru[] = [
  { slug: "local-walker", name: "Local Walker", city: "Quakertown", state: "PA", services: ["Dog Walking"], bookable: true },
  { slug: "not-a-walker", name: "Local Sitter", city: "Quakertown", state: "PA", services: ["Pet Sitting"], bookable: true },
  { slug: "different-town", name: "Other Walker", city: "Doylestown", state: "PA", services: ["Dog Walking"], bookable: true },
];

test("homepage has one connected Organization, WebSite and marketplace Service graph", () => {
  const schema = homepageSchema();
  assert.equal(schema["@context"], "https://schema.org");
  assert.deepEqual(schema["@graph"].map(node => node["@type"]), ["Organization", "WebSite", "Service"]);
  const [organization, website, marketplace] = schema["@graph"];
  assert.equal(organization["@id"], ORGANIZATION_ID);
  assert.equal(organization.url, origin + "/");
  assert.equal(organization.logo, origin + "/social-preview-brand-v1.png");
  assert.equal(organization.contactPoint?.email, "support@sitguru.com");
  assert.deepEqual(organization.sameAs, SITGURU_OFFICIAL_SOCIAL_LINKS.map(s => s.href));
  assert.equal(website["@id"], WEBSITE_ID);
  assert.equal(website.publisher?.["@id"], ORGANIZATION_ID);
  assert.equal(marketplace["@id"], MARKETPLACE_SERVICE_ID);
  assert.equal(marketplace.provider?.["@id"], ORGANIZATION_ID);
  assert.deepEqual(marketplace.areaServed?.map(a => a.name), [
    "Bucks County, PA", "Quakertown, PA", "Doylestown, PA",
    "Philadelphia area, PA", "Pennsylvania", "New Jersey",
  ]);
  assert.deepEqual(marketplace.hasOfferCatalog?.itemListElement.map(o => o.itemOffered.name), [
    "Dog Walking", "Drop-In Visits", "Pet Sitting", "Pet Boarding", "Day Care",
  ]);
  assert.doesNotMatch(serializeJsonLd(schema), /aggregateRating|priceCurrency|"price":/);
});

test("JSON-LD serialization safely escapes script-like user input", () => {
  const original = { name: "</script><script>alert('x')</script>" };
  const encoded = serializeJsonLd(original);
  assert.ok(!encoded.includes("<"));
  assert.deepEqual(JSON.parse(encoded), original);
});

test("homepage metadata has one brand suffix, canonical and approved social preview", () => {
  const metadata = publicPageMetadata("/", HOME_TITLE, HOME_DESCRIPTION);
  assert.deepEqual(metadata.title, { absolute: HOME_TITLE + " | SitGuru" });
  assert.equal(metadata.alternates?.canonical, origin + "/");
  assert.equal(metadata.description, HOME_DESCRIPTION);
  assert.match(JSON.stringify(metadata.openGraph), /social-preview-brand-v1\.png/);
  assert.equal(metadata.openGraph?.title, "SitGuru | Your Free Pet Care Marketplace");
  assert.equal(HOME_DESCRIPTION.length <= 160, true);
});

test("local landing metadata and graph match actual available service and location", () => {
  const matching = localGurus(directory, service, location);
  assert.equal(matching.length, 1);
  const metadata = buildLocalCareMetadata(service, location, matching);
  const path = "/dog-walkers/quakertown-pa";
  const url = origin + path;
  assert.deepEqual(metadata.title, { absolute: "Dog Walkers in Quakertown, PA | SitGuru" });
  assert.equal(metadata.alternates?.canonical, url);
  assert.deepEqual(metadata.robots, { index: true, follow: true });
  const graph = buildLocalCareSchema(service, location, matching);
  assert.ok(graph);
  const [collection, breadcrumb, gurus] = graph["@graph"];
  assert.equal(collection.url, url);
  assert.equal(collection.isPartOf?.["@id"], WEBSITE_ID);
  assert.equal(collection.about?.["@id"], MARKETPLACE_SERVICE_ID);
  assert.equal(breadcrumb.itemListElement?.length, 3);
  assert.equal(gurus.numberOfItems, 1);
  assert.deepEqual(gurus.itemListElement, [
    { "@type": "ListItem", position: 1, name: "Local Walker", url: origin + "/guru/local-walker" },
  ]);
  assert.ok(indexableLocalPages(directory).some(page => page.path === path));
});

test("empty locations remain noindex and have no list schema or sitemap eligibility", () => {
  const metadata = buildLocalCareMetadata(service, location, []);
  assert.deepEqual(metadata.robots, { index: false, follow: true });
  assert.match(metadata.description ?? "", /No matching published profiles yet/);
  assert.equal(buildLocalCareSchema(service, location, []), null);
  assert.equal(indexableLocalPages([]).length, 0);
});

test("all six existing landing page types have distinct service-specific guidance", () => {
  const guidance = LOCAL_SERVICES.map(localCareGuidance);
  assert.equal(new Set(guidance).size, LOCAL_SERVICES.length);
  for (const s of LOCAL_SERVICES) {
    const metadata = buildLocalCareMetadata(s, location, []);
    assert.match(metadata.description ?? "", /Quakertown, PA/);
    assert.equal(metadata.alternates?.canonical, origin + "/" + s.path + "/quakertown-pa");
  }
});

test("homepage renders the graph once and directory navigation is crawlable", () => {
  assert.match(readFileSync("app/page.tsx", "utf8"), /<JsonLd data=\{homepageSchema\(\)\}/);
  assert.doesNotMatch(readFileSync("app/layout.tsx", "utf8"), /application\/ld\+json|organizationSchema/);
  assert.match(readFileSync("app/_home-page.tsx", "utf8"), /href="\/pet-care"/);
  const sitemap = readFileSync("app/sitemap.ts", "utf8");
  assert.doesNotMatch(sitemap, /\/find-care|lastModified:\s*now/);
  assert.match(sitemap, /indexableLocalPages\(directory\)/);
});
