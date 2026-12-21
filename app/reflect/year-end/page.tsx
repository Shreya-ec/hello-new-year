import { Journal } from "@/features/reflect";
import { rewindSeo } from "../rewind-seo";

export const metadata = rewindSeo.metadata;

export default function Page() {
  return (
    <>
      <Journal />
      {rewindSeo.schema}
    </>
  );
}
