import { Museum } from "@/features/reflect";

// Keep old bookmarks and saved photo albums available without advertising a second editor.
export const metadata = {
  title: "Memory Scrapbook · Saved Work | HELLO 2027",
  description: "Reopen a scrapbook you saved in this browser.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Museum />;
}
