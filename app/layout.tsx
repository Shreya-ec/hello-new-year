import "@fontsource-variable/dm-sans";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/space-grotesk";
import "@fontsource/pinyon-script/latin.css";
import "./globals.css";
import "./journey.css";
import "./shared.css";
import { Frame } from "@/components/Frame";
import { siteUrl } from "@/lib/site";

export const metadata = {
  metadataBase: siteUrl,
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
    ],
  },
  title: {
    default: "HELLO 2027 • A new year. A thousand possibilities.",
    template: "%s • HELLO 2027",
  },
  description:
    "Your little corner of the internet to dream, reflect and celebrate. Make a vision board, revisit 2026 and count down together.",
  twitter: {
    card: "summary_large_image",
    title: "HELLO 2027",
    images: ["/sky.webp"],
  },
  openGraph: {
    images: [{ url: "/sky.webp", alt: "A crescent moon over violet clouds" }],
    siteName: "HELLO 2027",
    type: "website",
    title: "HELLO 2027",
    description: "A new year. A thousand possibilities.",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Frame>{children}</Frame>
      </body>
    </html>
  );
}
