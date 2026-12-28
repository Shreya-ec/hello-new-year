// These are logical parents. Reset keeps its original public URL.
export const primary = [
  { label: "Reflect", href: "/reflect", anchor: "stories" },
  { label: "Create", href: "/create", anchor: "dream" },
  { label: "Celebrate", href: "/explore", anchor: "traditions" },
  { label: "Play", href: "/play", anchor: "play" },
  { label: "Midnight", href: "/midnight", anchor: "celebrate" },
] as const;

export const exploreTabs = [
  { label: "World Traditions", href: "/explore/#traditions" },
  { label: "Celebration Ideas", href: "/explore/#ideas" },
  { label: "Year-End Activities", href: "/explore/#before" },
] as const;

// Keep the existing project keys independent of their customer-facing names.
export const activities = {
  wrapped: {
    label: "Rewind 2026",
    href: "/reflect/2026-wrapped",
    detail: "Revisit your year in six chapters and make a personal scrapbook.",
  },
  journal: { label: "Year-end journal", href: "/reflect/year-end" },
  museum: {
    label: "Memory Scrapbook",
    href: "/reflect/memory-museum",
    detail: "Turn favourite photographs into a dated collage.",
  },
  thanks: {
    label: "Rewind 2026 · Gratitude",
    href: "/reflect/gratitude",
    detail: "Keep a list of small kindnesses.",
  },
  leave: {
    label: "Leave It in 2026",
    href: "/reflect/leave-it",
    detail: "Cross out what you’re leaving behind and make a Story card.",
  },
  vision: {
    label: "Vision Board Studio",
    href: "/create/vision-board",
    detail: "Arrange photographs, stickers and words.",
  },
  bucket: {
    label: "Bucket List",
    href: "/create/bucket-list",
    detail: "Gather the stories you want to tell in December.",
  },
  letter: {
    label: "Letter to Future Self",
    href: "/create/future-self",
    detail: "Seal a thought for another day.",
  },
  greeting: {
    label: "Greeting Cards",
    href: "/create/greeting",
    detail: "Pick a wish and make it yours.",
  },
  goodies: {
    label: "Wallpapers & Printables",
    href: "/create/goodies",
    detail: "Wallpapers, calendars and printable pages.",
  },
  reset: {
    label: "Guided Reset",
    href: "/reset",
    detail: "Choose a small change for your space, habits or routine.",
  },
  era: {
    label: "2027 Era Quiz",
    href: "/play/2027-era",
    detail: "Five choices, six possible new beginnings.",
  },
  fortune: {
    label: "Fortune Cards",
    href: "/play/fortune",
    detail: "Draw a message from the stars.",
  },
  games: {
    label: "Party Games",
    href: "/play/party-games",
    detail: "Three games to play around the table.",
  },
  wishes: {
    label: "Wish Jar",
    href: "/play/wish-jar",
    detail: "Invite friends to leave you a folded note.",
  },
} as const;

export const hubs = {
  reflect: [activities.wrapped, activities.museum, activities.leave],
  create: [
    activities.vision,
    activities.bucket,
    activities.letter,
    activities.greeting,
    activities.goodies,
    activities.reset,
  ],
  play: [
    activities.era,
    activities.fortune,
    activities.games,
    activities.wishes,
  ],
};

export function sectionFor(pathname: string) {
  const root = pathname.split("/")[1];
  const parent = root === "reset" ? "create" : root;
  return primary.find((item) => item.href === "/" + parent);
}

export const shelf: Record<string, { label: string; href: string }> = {
  rewind: activities.wrapped,
  wrapped: activities.wrapped,
  journal: activities.journal,
  museum: activities.museum,
  thanks: activities.thanks,
  vision: activities.vision,
  bucket: activities.bucket,
  letter: activities.letter,
  greeting: activities.greeting,
  reset: activities.reset,
  wishes: { label: "My wishes", href: "/saved/wishes/" },
  before: exploreTabs[2],
};
