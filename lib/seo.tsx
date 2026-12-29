import type { Metadata } from "next";
import { sectionFor, type primary, type activities } from "./navigation";
import { publicSite } from "./site";

const brand = "HELLO 2027";
type Path =
  | "/"
  | (typeof primary)[number]["href"]
  | (typeof activities)[keyof typeof activities]["href"];

// Only static editorial content goes into search and sharing metadata.
export function pageSeo(path: Path, name: string, description: string) {
  const title = path === "/" ? brand + " – " + name : name + " | " + brand;
  const url =
    publicSite && new URL(path === "/" ? path : path + "/", publicSite).href;
  // Jar invitations share one public thumbnail, independent of the private link.
  const jar = path === "/play/wish-jar";
  const images = publicSite
    ? [
        {
          url: new URL(jar ? "/wish-jar.jpg" : "/hello-2027.jpg", publicSite)
            .href,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: jar
            ? "A glass Wish Jar tied with a pink bow and filled with tiny sealed envelopes"
            : "HELLO 2027 with a gold page curl revealing the midnight sky",
        },
      ]
    : undefined;
  const metadata: Metadata = {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      type: "website",
      siteName: brand,
      title,
      description,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
    robots: publicSite
      ? { index: true, follow: true, "max-image-preview": "large" }
      : { index: false, follow: false },
  };
  if (!publicSite || !url) return { metadata, schema: null };

  const parent = sectionFor(path);
  const siteId = publicSite.href + "#website";
  const crumbs = [{ name: brand, item: publicSite.href }];
  if (parent && parent.href !== path) {
    crumbs.push({
      name: parent.label,
      item: new URL(parent.href + "/", publicSite).href,
    });
  }
  if (parent) {
    crumbs.push({
      name: parent.href === path ? parent.label : name,
      item: url,
    });
  }

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        name: brand,
        url: publicSite.href,
        inLanguage: "en",
      },
      {
        "@type":
          parent?.href === path && path !== "/midnight"
            ? "CollectionPage"
            : "WebPage",
        "@id": url + "#webpage",
        url,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": siteId },
        breadcrumb:
          crumbs.length > 1
            ? {
                "@type": "BreadcrumbList",
                itemListElement: crumbs.map(({ name, item }, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name,
                  item,
                })),
              }
            : undefined,
      },
    ],
  };
  return {
    metadata,
    schema: (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
    ),
  };
}
