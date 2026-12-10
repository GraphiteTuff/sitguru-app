import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/config/site";

export default function robots(): MetadataRoute.Robots {
  const origin = SITE_CONFIG.productionOrigin;
  // Specific user-agent rules replace the wildcard group, so keep the
  // same exclusions for search crawlers. Robots are not access control.
  const disallow = [
    "/admin", "/api/", "/manager", "/intern", "/auth/",
    "/guru/dashboard", "/guru/walk", "/guru/bookings", "/guru/messages",
    "/guru/profile", "/guru/application", "/parent/walk",
    "/customer/dashboard", "/customer/bookings", "/customer/messages",
    "/ambassador/dashboard", "/messages", "/my-pets", "/account", "/book/",
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: "OAI-SearchBot", allow: "/", disallow },
    ],
    sitemap: origin + "/sitemap.xml",
    host: origin,
  };
}
