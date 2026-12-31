export const memories = [
  "What did I make my whole personality for two weeks in 2026?",
  "Which 2026 photo of us deserves to be framed, and which one needs deleting?",
  "What was my most dramatic ‘I’m never doing that again’ this year?",
  "Who got the first call when I had big news this year?",
  "Which tiny inconvenience turned into our favourite inside joke?",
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
  "start a countdown ten seconds early and take the whole room with them",
  "vanish at midnight and come back with a plate of momos",
  "send a ‘home safe’ text from the dance floor",
  "ask for the group photo and then request 14 retakes",
  "start a 2027 fitness group and mute it by January 2",
  "make friends with the DJ and take over the playlist",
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

const dilemmaPacks: [string, string][][] = [
  // Everyday trade-offs
  [
    ["Never wait in a queue again", "Never wash another dish"],
    ["Get half-price groceries for life", "Never pay another electricity bill"],
    [
      "Always find a seat on a crowded train",
      "Hit every green light on your commute",
    ],
    ["Have a house that cleans itself", "Have a fridge that restocks itself"],
    [
      "Spend a week in slightly damp socks",
      "Spend a week with a popcorn kernel in your teeth",
    ],
    [
      "Have a pocket that always has the perfect snack",
      "Have a drawer that finds anything you’ve lost",
    ],
    [
      "Get a surprise day off every month",
      "Save all 12 days for one long holiday",
    ],
    [
      "Have perfect hair every day",
      "Have every outfit fit straight off the rack",
    ],
    [
      "Get a guaranteed afternoon nap every day",
      "Sleep in as late as you want every Sunday",
    ],
    [
      "Live rent-free above a karaoke bar",
      "Pay full rent to wake up beside the sea",
    ],
  ],
  // Food debates
  [
    ["Give up crispy food for a year", "Give up melted cheese for a year"],
    [
      "Get free street food anywhere for life",
      "Eat at any fancy restaurant free once a month",
    ],
    [
      "Have a chef who picks every meal",
      "Cook whatever you like with free ingredients",
    ],
    [
      "Always get the crunchy corner of the brownie",
      "Always get the gooey middle",
    ],
    [
      "Eat every meal with a tiny spoon",
      "Drink everything from a giant soup bowl",
    ],
    [
      "Bring back one snack they stopped making",
      "Get a lifetime supply of your current favourite",
    ],
    [
      "Let a stranger order for you at every restaurant",
      "Order the same dish every time you go out",
    ],
    [
      "Eat a bowl of rice one grain at a time",
      "Eat a bowl of soup with a fork",
    ],
    ["Have fries that stay hot forever", "Have ice cream that never melts"],
    [
      "Eat your favourite meal every day for a year",
      "Give it up for a year and try a new dish each day",
    ],
  ],
  // Travel and days out
  [
    [
      "Take a mystery flight tonight with a backpack",
      "Wait a year for a luxury trip you plan yourself",
    ],
    [
      "Fly free for life in the middle seat",
      "Fly first class for free once a year",
    ],
    ["Spend a night alone in a museum", "Get an empty theme park for one hour"],
    [
      "Take a road trip with no music",
      "Take a road trip with one song on repeat",
    ],
    [
      "Have a free hotel anywhere you go",
      "Have free transport wherever you go",
    ],
    [
      "Spend a week in a treehouse with no Wi-Fi",
      "Spend a weekend in a penthouse with a private pool",
    ],
    [
      "See the northern lights from a glass cabin",
      "Swim in a bay that glows at night",
    ],
    [
      "Go on holiday and take no photos at all",
      "Take a film crew on holiday with you",
    ],
    [
      "Visit a new city every weekend for a year",
      "Live in your dream city for three months",
    ],
    [
      "Take a six-hour flight with no legroom",
      "Take a twelve-hour train ride with a bed",
    ],
  ],
  // Awkward moments
  [
    [
      "Wave back at someone waving past you",
      "Say ‘you too’ when the waiter says ‘enjoy’",
    ],
    [
      "Have your last five searches on a billboard",
      "Have your last five selfies on a bus",
    ],
    [
      "Walk into a glass door in a busy café",
      "Spend a full minute pushing a door marked ‘pull’",
    ],
    [
      "Start a slow clap nobody joins",
      "Blow out the candles on someone else’s cake",
    ],
    [
      "Have your stomach growl into a live mic",
      "Have your ringtone go off during a speech",
    ],
    [
      "Send a screenshot to the person in it",
      "Play a private voice note on a packed train",
    ],
    [
      "Tell a joke and hear absolute silence",
      "Laugh out loud at a story that wasn’t a joke",
    ],
    [
      "Wear a dinosaur costume to a formal dinner",
      "Turn up in a tuxedo at a pool party",
    ],
    [
      "Walk around all day with a price tag on your jeans",
      "Give a whole speech with spinach in your teeth",
    ],
    [
      "Get caught practising your award speech",
      "Get caught pretending to be on a call",
    ],
  ],
  // Odd superpowers
  [
    [
      "Pause time for ten minutes a day",
      "Undo the last ten seconds whenever you want",
    ],
    [
      "Talk to animals but only by barking",
      "Speak every language but only while singing",
    ],
    [
      "Teleport anywhere but arrive in pyjamas",
      "Fly anywhere at walking speed",
    ],
    [
      "Have a personal theme song announce every entrance",
      "Have confetti fall every time you lie",
    ],
    [
      "Shrink to the size of a coin for an hour",
      "Grow as tall as a building for five minutes",
    ],
    [
      "See a replay of anything you’ve forgotten",
      "See the next five minutes once a day",
    ],
    [
      "Know exactly when someone is lying",
      "Know exactly what will make someone laugh",
    ],
    [
      "Send ten words to your younger self",
      "Get a ten-second voice note from future you",
    ],
    [
      "Be invisible only while holding your breath",
      "Read minds but sneeze every time you do",
    ],
    ["Choose your dreams every night", "Replay any dream like a movie"],
  ],
  // Music, screens and celebrations
  [
    [
      "Count down to midnight on a snowy peak",
      "Watch the first sunrise of 2027 on a beach",
    ],
    ["Relive your best day of 2026", "Preview one random day of 2027"],
    [
      "Get front-row tickets but go alone",
      "Take the whole group but sit in the last row",
    ],
    [
      "Only watch films you’ve already seen",
      "Only listen to songs you’ve never heard",
    ],
    [
      "Give up the skip button on every playlist",
      "Give up the pause button on every film",
    ],
    [
      "Have every movie spoiled halfway through",
      "Miss the last five minutes of every movie",
    ],
    [
      "Win a talent show with a skill you hate",
      "Come second doing the thing you love",
    ],
    [
      "Pick the party food but eat last",
      "Pick the playlist but dance to every song",
    ],
    [
      "Have a phone that never runs out of battery",
      "Have perfect internet everywhere you go",
    ],
    [
      "Watch your favourite film again for the first time",
      "Get one more season of a show that ended too soon",
    ],
  ],
];

export const dilemmas = dilemmaPacks.flat();
export const dilemmaRounds = dilemmaPacks.length;

// Keep the lobby preview first and draw one question from every other topic.
export function dealDilemmas(first?: number, previous: string[][] = []) {
  const opener = first === undefined ? undefined : dilemmas[first];
  const rest = dilemmaPacks
    .filter((pack) => !opener || !pack.includes(opener))
    .map(
      (pack) =>
        deal(
          pack.filter((pair) => !previous.includes(pair)),
          1,
        )[0],
    );
  const shuffled = deal(rest, rest.length);
  return opener ? [opener, ...shuffled] : shuffled;
}

export function deal<T>(deck: T[], count: number) {
  const pool = [...deck];
  return Array.from(
    { length: count },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
}
