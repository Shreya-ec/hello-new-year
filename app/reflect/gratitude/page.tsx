import { Gratitude } from "@/features/reflect";
import { rewindSeo } from "../rewind-seo";

export const metadata = rewindSeo.metadata;

export default function Page() {
  return (
    <>
      <Gratitude />
      {rewindSeo.schema}
    </>
  );
}
