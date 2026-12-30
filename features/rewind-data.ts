import { z } from "zod";

export const chapters = [
  { title: "The Highlights", numeral: "I", start: 0 },
  { title: "The People", numeral: "II", start: 3 },
  { title: "The Lessons", numeral: "III", start: 6 },
  { title: "The Gratitude", numeral: "IV", start: 9 },
  { title: "Let It Go", numeral: "V", start: 12 },
  { title: "The Final Page", numeral: "VI", start: 13 },
];

export const pages = [
  {
    id: "favourite",
    label: "My favourite memory",
    question: "Which memory still makes you smile?",
    choices: ["A trip", "A night with friends", "A morning at home"],
    photos: [45, 46, 47],
  },
  {
    id: "relive",
    label: "Once more, please",
    question: "If you could live one moment twice, which would it be?",
    choices: ["A long hug", "Dancing all night", "An evening by the sea"],
    photos: [48, 49, 50],
  },
  {
    id: "proud",
    label: "Quietly proud of",
    question: "What did you do that deserves a little applause?",
    choices: [
      "Starting something",
      "Showing up for someone",
      "Taking time off",
    ],
    photos: [51, 52, 53],
  },
  {
    id: "special",
    label: "My person",
    question: "Who made ordinary days feel special?",
    choices: ["An old friend", "My family", "Someone new"],
    photos: [54, 55, 56],
  },
  {
    id: "grateful",
    label: "Someone to thank",
    question: "Who would you write a thank-you note to?",
    choices: ["My biggest fan", "A patient teacher", "The friend who called"],
    photos: [57, 58, 59],
  },
  {
    id: "changed",
    label: "A bond that changed",
    question: "Which relationship feels different now?",
    choices: ["We grew closer", "We found our way back", "We grew apart"],
    photos: [60, 61, 62],
  },
  {
    id: "lesson",
    label: "A lesson I’ll keep",
    question: "What did this year teach you?",
    choices: ["When to rest", "How to start over", "Who to call"],
    photos: [63, 64, 65],
  },
  {
    id: "challenge",
    label: "Something I got through",
    question: "What felt impossible until you did it?",
    choices: ["A difficult goodbye", "Speaking up", "Starting again"],
    photos: [66, 67, 68],
  },
  {
    id: "perspective",
    label: "A different view",
    question: "What do you see differently now?",
    choices: ["What success means", "What I need", "Where home is"],
    photos: [69, 70, 71],
  },
  {
    id: "small",
    label: "Little joys",
    question: "What tiny pleasure made the year sweeter?",
    choices: ["Slow mornings", "Fresh flowers", "Long walks"],
    photos: [72, 73, 74],
  },
  {
    id: "experience",
    label: "Glad I said yes",
    question: "Which experience are you glad you made time for?",
    choices: ["A new hobby", "A weekend away", "Dinner together"],
    photos: [75, 76, 77],
  },
  {
    id: "remember",
    label: "Worth remembering",
    question: "Who do you picture in a moment you hope to keep?",
    choices: ["Us, laughing", "Family at home", "Me, at peace"],
    photos: [78, 79, 80],
  },
  {
    id: "release",
    label: "Let It Go",
    question: "What can stay here in 2026?",
    choices: [],
    photos: [],
  },
  {
    id: "word",
    label: "My word of the year",
    question: "If 2026 had a title, what would it be?",
    choices: ["Wonder", "Courage", "Home"],
    photos: [81, 82, 83],
  },
  {
    id: "message",
    label: "A note to myself",
    question: "What would you say to the you who lived this year?",
    choices: ["Look how far you came", "You were enough", "Keep making things"],
    photos: [84, 85, 86],
  },
];

// The last answer is explicitly for the shared card. The full book’s
// private release page never contributes data to either recap.
export const quickPages = [
  { ...pages[0], question: "What made you happiest in 2026?" },
  { ...pages[3], question: "Who made your year special?" },
  {
    id: "quickLeaving",
    label: "I’m leaving behind",
    question: "What are you leaving in 2026?",
    choices: [
      "Overthinking",
      "Saying yes to everything",
      "Waiting for the perfect time",
    ],
    photos: [],
  },
];

export const journalLabels = [
  "Where did you surprise yourself?",
  "What changed in your work or studies?",
  "Which relationship did you nurture?",
  "When did you feel most at ease in your body?",
  "Which experience changed your perspective?",
  "What are you grateful for today?",
  "Which lesson are you carrying forward?",
  "What are you ready to leave behind?",
];
export const recapLabels = [
  "Proudest moment",
  "Favourite memory",
  "Plot twist",
  "Lesson",
  "My person",
  "Leaving behind",
  "My word",
  "A note to myself",
];
export const oldNotes = z.array(z.string().catch("")).max(8);
export const draftSchema = z.object({
  quickStep: z
    .number()
    .int()
    .min(0)
    .max(quickPages.length - 1)
    .catch(0)
    .optional(),
  step: z
    .number()
    .int()
    .min(0)
    .max(pages.length - 1)
    .catch(0),
  answers: z
    .record(z.string(), z.string().catch(""))
    .catch({})
    .transform((values) =>
      Object.fromEntries(
        [...pages, quickPages[2]]
          .filter((p) => p.id !== "release" && values[p.id]?.trim())
          .map((p) => [p.id, values[p.id]]),
      ),
    ),
});
export type Draft = z.infer<typeof draftSchema>;
export function fromRecap(values: string[]): Draft {
  // Keep private and unmatched legacy notes in the archive.
  const [proud, favourite, , lesson, special, , word, message] = values;
  return draftSchema.parse({
    step: 0,
    answers: { proud, favourite, lesson, special, word, message },
  });
}
export const gallerySchema = z
  .array(
    z
      .object({
        src: z.string().startsWith("data:image/jpeg;base64,").catch(""),
        caption: z.string().catch(""),
        date: z.string().catch(""),
        omitted: z.boolean().optional().catch(undefined),
      })
      .catch({ src: "", caption: "", date: "" }),
  )
  .max(12);
export type Memory = z.infer<typeof gallerySchema>[number];
