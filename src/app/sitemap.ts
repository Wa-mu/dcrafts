import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/supabase/config";
import { catalog } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  const staticPaths = [
    "",
    "/shop",
    "/custom-bouquet",
    "/about",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
    "/refund-policy",
    "/install",
  ];
  let productPaths: string[] = [];
  try {
    const products = await catalog();
    productPaths = products.map((p) => `/shop/${p.slug}`);
  } catch {
    productPaths = [];
  }
  return [...staticPaths, ...productPaths].map((path) => ({
    url: `${origin}${path}`,
  }));
}
