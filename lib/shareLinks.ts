import { activities } from "./navigation";
import { publicSite } from "./site";
import type { Story } from "./traditionArt";

// Use public activity paths only. The current URL may include a private jar invite.
const origin = publicSite?.origin ?? "https://hellonewyear.pages.dev";
function link(prompt: string, path: string, fragment = "") {
  return { prompt, url: origin + path + "/" + fragment };
}
export type ShareLink = ReturnType<typeof link>;

export const gameNames = [
  "2026 memory quiz",
  "Would you rather",
  "Most likely to",
] as const;
export type GameName = (typeof gameNames)[number];
export const gameFragment = (name: GameName) =>
  "#" + name.toLowerCase().replaceAll(" ", "-");

export const cardLinks = {
  greeting: link(
    "Create and share your own New Year wish at",
    activities.greeting.href,
  ),
  jar: link("Start your own Wish Jar at", activities.wishes.href),
  leave: link("What are you leaving in 2026?", activities.leave.href),
  rewind: link("Relive your 2026 in six chapters.", activities.wrapped.href),
  quick: link(
    "What was your 2026 like? Find out in three questions.",
    activities.wrapped.href,
    "#quick",
  ),
  era: link("What’s your 2027 era?", activities.era.href),
  fortune: link("Pick a card for your 2027 fortune.", activities.fortune.href),
  midnight: link(
    "Make your own midnight celebration card.",
    "/midnight",
    "#card",
  ),
  game: (name: GameName) =>
    link(
      "Play " + name + " with friends.",
      activities.games.href,
      gameFragment(name),
    ),
  tradition: (country: Story["country"]) =>
    link(
      "See how " + country + " welcomes the New Year.",
      "/explore",
      "#traditions-" + country.toLowerCase(),
    ),
};
