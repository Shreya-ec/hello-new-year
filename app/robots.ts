import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // Allow crawlers to see the noindex directive on preview pages.
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: publicSite && new URL("/sitemap.xml", publicSite).href,
  };
}
