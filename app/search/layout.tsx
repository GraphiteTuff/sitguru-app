import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicPageMetadata } from "@/lib/seo/site-seo";

export const metadata: Metadata = publicPageMetadata(
  "/search",
  "Search Local Pet Sitters and Dog Walkers",
  "Search by city, state, ZIP code or service to find independent Pet Gurus for dog walking, pet sitting, drop-in visits, boarding and daycare.",
);

export default function SearchLayout({ children }: { children: ReactNode }) {
  return children;
}
