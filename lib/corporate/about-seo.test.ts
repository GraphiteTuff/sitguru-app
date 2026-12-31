import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ABOUT_TITLE, ABOUT_DESCRIPTION, ABOUT_SOCIAL_TITLE, ABOUT_URL, aboutMetadata, aboutSchema } from "./about-seo";
import { TRUST_FRAMEWORK } from "./identity";
import { ORGANIZATION_ID, WEBSITE_ID, serializeJsonLd } from "../seo/site-seo";

test("About metadata has one canonical URL and page-specific search and social copy", () => {
  const meta = aboutMetadata();
  assert.equal(meta.alternates?.canonical, ABOUT_URL);
  assert.deepEqual(meta.title, { absolute: ABOUT_TITLE });
  assert.equal(meta.description, ABOUT_DESCRIPTION);
  assert.equal(meta.openGraph?.title, ABOUT_SOCIAL_TITLE);
  assert.equal(meta.twitter?.title, ABOUT_SOCIAL_TITLE);
  assert.match(JSON.stringify(meta.openGraph), /social-preview-brand-v1\.png/);
  assert.match(ABOUT_DESCRIPTION, /pet sitters, dog walkers/);
});

test("About schema identifies the existing company and canonical TRUST section without invented ratings", () => {
  const schema = aboutSchema();
  const [page, trust, breadcrumb] = schema["@graph"];
  assert.equal(page["@type"], "AboutPage");
  assert.deepEqual(page.mainEntity, { "@id": ORGANIZATION_ID });
  assert.deepEqual(page.isPartOf, { "@id": WEBSITE_ID });
  assert.deepEqual(page.hasPart, { "@id": ABOUT_URL + "#trust-framework" });
  assert.equal(trust["@id"], ABOUT_URL + "#trust-framework");
  for (const p of TRUST_FRAMEWORK) assert.ok(trust.description?.includes(p.title));
  assert.equal(breadcrumb.itemListElement?.length, 2);
  assert.doesNotMatch(serializeJsonLd(schema), /aggregateRating|reviewCount|FAQPage/);
});

test("public About route retains the approved framework, crawlable anchors, and focused content", () => {
  const page = readFileSync("app/about/page.tsx", "utf8");
  assert.match(page, /<CorporateIdentity anchors \/>/);
  assert.match(page, /<JsonLd data=\{aboutSchema\(\)\} \/>/);
  assert.match(page, /aria-label="Explore About SitGuru"/);
  for (const id of ["our-story", "who-we-serve", "trust-in-action", "grow-with-sitguru", "about-faq"]) {
    assert.match(page, new RegExp('id="' + id + '"'));
    assert.ok(page.includes('"#' + id + '"'));
  }
  assert.match(page, /<details/);
  assert.doesNotMatch(page, /const careSteps/);
  const journey = readFileSync("components/about/SitGuruJourney.tsx", "utf8");
  assert.match(journey, /journeyFeatures\.filter\(feature => feature\.icon === "reads" \|\| feature\.icon === "studio"\)/);
  const footer = readFileSync("components/Footer.tsx", "utf8");
  assert.match(footer, /\/about#trust-framework/);
});
