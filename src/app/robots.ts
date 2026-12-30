import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/supabase/config";

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/checkout", "/favorites", "/auth"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
