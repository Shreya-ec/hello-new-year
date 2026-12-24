export const memories = [
  "Which meal from 2026 would I order again right now?",
  "Which song did I play until everyone begged me to stop?",
  "What was my funniest mistake this year?",
  "What did I try for the first time in 2026?",
  "Which day would I rewind, right down to the outfit?",
  "Which phrase did I borrow from someone in this room?",
  "What was my most short-lived obsession?",
  "What was the best thing I bought for very little money?",
  "Which plan almost fell through and became a favourite memory?",
  "What would the title of my most chaotic night out be?",
  "What tiny win did I make a huge deal about?",
  "Which place became my unofficial second home?",
  "What did I swear I’d never do and then absolutely do?",
  "What was the last photo I sent to the group chat?",
  "Which 2026 story have you heard me tell at least three times?",
];

export const likely = [
  "turn a quick coffee into a three-hour adventure",
  "send a voice note at exactly midnight",
  "learn a whole dance before breakfast",
  "start a book club and forget to read the book",
  "make a new friend in a lift",
  "take a photo of everyone and be in none",
  "pack snacks for the whole group",
  "stick to a resolution until December",
  "leave the party with someone else’s dog as their new best friend",
  "turn a group chat joke into a real holiday booking",
  "end up on stage at a stranger’s wedding",
  "bring a spreadsheet to a spontaneous road trip",
  "order fries for the table and eat them all",
  "save the party with a suspiciously specific playlist",
  "accidentally go viral in the background of a video",
  "say ‘I’m five minutes away’ while still in a towel",
];

export const dilemmas = [
  [
    "Relive your best day of 2026 with no memory of it",
    "See one day of 2027 but never know the date",
  ],
  [
    "Watch the first sunrise from a snowy peak with your best friend",
    "Count down on a tropical beach with a hundred strangers",
  ],
  [
    "Free front-row tickets all year, but you go alone",
    "Free train trips with friends, but they pick every stop",
  ],
  [
    "A private chef who chooses every meal",
    "A spotless home, but your mum decorates it",
  ],
  [
    "Send ten words to your younger self",
    "Get a ten-second voice note from future you",
  ],
  [
    "Keep every photo but lose the songs tied to them",
    "Keep the soundtrack but lose the photos",
  ],
  [
    "Let your friends write your dating profile",
    "Let your parents choose your first date",
  ],
  [
    "Read your last three deleted texts aloud",
    "Hand the group your search history for a minute",
  ],
  [
    "Have your crush narrate your year in review",
    "Have your ex make the slideshow",
  ],
  [
    "Swap wardrobes with the person on your left for a month",
    "Let the person on your right pick your next haircut",
  ],
  [
    "Know exactly who has a crush on you",
    "Know exactly what your friends said after your first meeting",
  ],
  [
    "Live rent-free above a karaoke bar",
    "Pay full rent to wake up beside the sea",
  ],
  [
    "Always arrive an hour early with no phone",
    "Always arrive ten minutes late with coffee for everyone",
  ],
  [
    "Turn every awkward pause into a dance break",
    "Hear a laugh track every time you flirt",
  ],
  [
    "Get a surprise day off every month",
    "Save all twelve days for one epic trip",
  ],
  [
    "Host every party and never clean up",
    "Clean up every party but control the guest list",
  ],
  [
    "Win a lifetime of fancy dinners for one",
    "Get unlimited street food for the whole crew",
  ],
  [
    "Know the ending of every film before it starts",
    "Forget every film so you can see it fresh",
  ],
  [
    "Be famous for a talent you secretly hate",
    "Be everyone’s anonymous favourite artist",
  ],
  [
    "Get one honest answer to any question",
    "Take back one sentence you wish you’d never said",
  ],
  [
    "Have your dreams screened at the cinema",
    "Have your inner monologue play on the bus",
  ],
  [
    "A dream job with your worst school rival",
    "An ordinary job with your funniest friend",
  ],
  [
    "Only communicate in song lyrics on dates",
    "Only use work email language in the group chat",
  ],
  [
    "Take a mystery flight tonight with only a backpack",
    "Plan a luxury trip a year away with no changes allowed",
  ],
  [
    "Have every pet tell you what it thinks of you",
    "Understand every baby but have to answer out loud",
  ],
  [
    "Never need sleep but everyone else still does",
    "Sleep eight hours and choose your dreams",
  ],
  [
    "Delete every social app for a year",
    "Let your friends post once a week on your behalf",
  ],
  [
    "Reunite with every old friend for one evening",
    "Meet your future best friend a year early",
  ],
  [
    "Get a redo button for one whole day",
    "Pause time for ten minutes every Friday",
  ],
  [
    "Have a personal theme song announce every entrance",
    "Have confetti fall every time you lie",
  ],
];

export function deal<T>(deck: T[], count: number) {
  const pool = [...deck];
  return Array.from(
    { length: count },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
}
