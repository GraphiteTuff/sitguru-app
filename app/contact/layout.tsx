import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicPageMetadata } from "@/lib/seo/site-seo";

export const metadata: Metadata = publicPageMetadata(
  "/contact",
  "Contact Customer Support",
  "Need help with SitGuru? Contact our team about Pet Parent accounts, Pet Guru profiles, bookings, partnerships or marketplace questions.",
);

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
