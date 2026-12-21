import { Greeting } from "@/features/Greeting";
export const metadata = {
  description: "Make a personalised New Year card to download or share.",
  title: "Greeting Studio",
};
export default function Page() {
  return <Greeting />;
}
