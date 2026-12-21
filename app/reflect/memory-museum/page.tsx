import { Museum } from "@/features/reflect";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reflect/memory-museum",
  "Photo Scrapbook & Memory Collage Maker",
  "Arrange up to 12 photos from 2026, add dates and captions, then download a personal memory collage. Your photos stay in your browser.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Museum />
      {seo.schema}
    </>
  );
}
