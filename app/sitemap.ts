import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site";
import { primary, hubs } from "@/lib/navigation";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!publicSite) return [];
  // The journal compatibility route opens Rewind and has no separate entry.
  const paths = [...primary, ...Object.values(hubs).flat()];
  return [
    { url: publicSite.href },
    ...paths.map(({ href }) => ({ url: new URL(href + "/", publicSite).href })),
  ];
}
