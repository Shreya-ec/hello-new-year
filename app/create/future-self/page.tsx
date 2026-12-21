import { Letter } from "@/features/Letter";
export const metadata = {
  description:
    "Write a private letter, keep a PDF and set a calendar reminder.",
  title: "Letter to Future Self",
};
export default function Page() {
  return <Letter />;
}
