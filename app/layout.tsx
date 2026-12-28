import "@fontsource-variable/dm-sans";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/space-grotesk";
import "@fontsource/pinyon-script/latin.css";
import "./globals.css";
import "./journey.css";
import "./shared.css";
import "./parallax.css";
import { Frame } from "@/components/Frame";
import { publicSite } from "@/lib/site";

export const metadata = {
  metadataBase: publicSite,
  applicationName: "HELLO 2027",
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
  icons: {
    icon: [
      {
        url: "/favicon.ico?v=page",
        type: "image/x-icon",
        sizes: "16x16 32x32 48x48",
      },
      { url: "/favicon-16x16.png?v=page", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png?v=page", type: "image/png", sizes: "32x32" },
      { url: "/favicon.svg?v=page", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png?v=page",
        type: "image/png",
        sizes: "180x180",
      },
    ],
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
