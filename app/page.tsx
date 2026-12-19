import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { HOME_TITLE, HOME_DESCRIPTION, homepageSchema, publicPageMetadata } from "@/lib/seo/site-seo";
import HomePageClient from "./_home-page";

export const metadata: Metadata = publicPageMetadata("/", HOME_TITLE, HOME_DESCRIPTION);

export default function HomePage() {
  return (
    <>
      <JsonLd data={homepageSchema()} />
      <HomePageClient />
    </>
  );
}
