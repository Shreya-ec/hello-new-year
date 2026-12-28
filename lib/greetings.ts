// Each audience keeps the same index as existing saved greetings.
export const audiences = [
  "Friends",
  "Family",
  "Partner",
  "Colleagues",
  "Everyone",
  "Parents & Elders",
];
export const elders = audiences.indexOf("Parents & Elders");

// Keep each Hindi wish paired with the same sentiment in English.
export const hindiWishes = [
  [
    "शुभकामनाएँ",
    "ईश्वर आपको उत्तम स्वास्थ्य और दीर्घायु का आशीर्वाद दें। आपके घर में सदा सुख, शांति और समृद्धि बनी रहे।",
  ],
  [
    "माँ-पापा",
    "आपने बरसों हमारे सपने सँवारे। माँ-पापा, इस साल अपने मन की कीजिए। हम हर कदम पर आपके साथ हैं।",
  ],
  [
    "आशीर्वाद",
    "नए साल की शुरुआत आपके चरण स्पर्श से हो, यही मेरी कामना है। आपका स्नेह और आशीर्वाद सदा बना रहे।",
  ],
  [
    "बचपन की यादें",
    "बचपन में आपसे सुनी कहानियाँ आज भी याद हैं। इस साल आपके पास बैठकर आपके बचपन की कहानियाँ भी सुननी हैं।",
  ],
  [
    "सेहत और सुकून",
    "हर सुबह मन में उमंग हो, हर शाम अपनों का साथ हो। आप स्वस्थ रहें और यूँ ही मुस्कुराते रहें।",
  ],
  [
    "दूर से प्रणाम",
    "आज भले ही हम दूर हैं, पर नए साल की पहली याद आपकी ही आई। दूर से ही मेरा प्यार और प्रणाम स्वीकार कीजिए।",
  ],
] as const;
export const wishes = [
  [
    [
      "Auto-renewed",
      "Your bestie subscription has been renewed for 2027.\n\nIncludes unlimited outfit checks, emergency voice notes and one friend who will always tell you when there’s spinach in your teeth.",
    ],
    [
      "Boarding pass",
      "In 2027, may the group chat finally say\n\n“Gate 14, where are you?”\n\ninstead of\n\n“Guys, what dates work?”",
    ],
    [
      "The receipt",
      "Our 2027 tab\n\n2 iced coffees\n1 very long walk\n14 side quests\n0 problems solved\n\nSame time tomorrow?",
    ],
    [
      "Photo dump",
      "My wish for us in 2027 is a camera roll full of blurry photos because whoever took them was laughing too hard.",
    ],
    [
      "Plot armour",
      "May your crush reply, your screenshots land in the right chat and your front camera always give you a second to prepare. Happy 2027.",
    ],
    [
      "Long distance",
      "I want more of that first five minutes after we see each other, when we try to tell twelve stories at once. More train tickets in 2027, please.",
    ],
  ],
  [
    [
      "Family plan",
      "Our 2027 family plan includes unlimited second helpings, surprise visits and free tech support.\n\nPlease remember your passwords.",
    ],
    [
      "All aboard",
      "My 2027 wish is a family trip where we all make the train, nobody loses a charger and Mum gets to be in the photos.",
    ],
    [
      "Grocery list",
      "Shopping list for 2027\n\nExtra chairs\nThe good biscuits\nA bigger pot of tea\nMore Sundays with everyone home",
    ],
    [
      "One more take",
      "Here’s to 2027 and another 47 attempts at a family photo. My favourite will still be the one where nobody’s ready.",
    ],
    [
      "Family chat",
      "Manifesting a 2027 full of “reached safely”, “come down, I’m outside” and “made extra, bringing some over”.",
    ],
    [
      "The good plates",
      "Let’s use the good plates on a Wednesday this year. Having all of us at the table is enough of an occasion.",
    ],
  ],
  [
    [
      "My plus-one",
      "I checked my calendar for 2027. You’re down for every wedding, every sunset and every trip to buy one thing that turns into a whole afternoon.",
    ],
    [
      "Window seat",
      "My 2027 travel wish is very specific.\n\nA window seat for you, the middle seat for me and your head on my shoulder before takeoff.",
    ],
    [
      "For two",
      "Table for two, 2027\n\nOne starter to share\nTwo different mains\nHalf of yours, obviously\nOne walk home the long way",
    ],
    [
      "Favourite view",
      "I hope the prettiest photo I take in 2027 is still you, slightly out of focus, looking at something you wanted to show me.",
    ],
    [
      "Green flags",
      "Wishing us a year of fully charged phones, perfectly timed hugs and the rare miracle of both knowing what we want for dinner.",
    ],
    [
      "Ordinary days",
      "Everyone’s asking where I want to be at midnight. I’m thinking about a sleepy Tuesday in March, making toast with you. That’s the part I want all year.",
    ],
  ],
  [
    [
      "Calendar invite",
      "You’re invited to 2027.\n\nAgenda\nBig wins, proper lunches and an out-of-office message that stays on for two whole weeks.",
    ],
    [
      "OOO approved",
      "May your 2027 leave requests be approved before the flight price changes. Save me a tiny airport chocolate.",
    ],
    [
      "Pay slip",
      "Your 2027 package\n\nA raise worth calling home about\nCredit where it’s due\nA manager who replies “approved”\nFridays that end at five",
    ],
    [
      "Team photo",
      "Here’s to more days when we take the team photo because we’re celebrating something we built together. Proud to be in the frame with you.",
    ],
    [
      "Inbox zero",
      "May every “quick question” be quick, every attachment be attached and every “got a minute?” come with good news.",
    ],
    [
      "Unsung hero",
      "You made it easy to ask the questions I was embarrassed to ask. I hope 2027 puts someone like you in your corner, too.",
    ],
  ],
  [
    [
      "Vitamin C",
      "Wishing you lots of vitamin C for 2027\n\nCash\nConfidence\nCelebrations\nCareer success\nCute destinations",
    ],
    [
      "Flight mode",
      "May your most frequent notification in 2027 be\n\n“Your flight is ready for check-in.”\n\nSecond place goes to “Salary credited.”",
    ],
    [
      "Your receipt",
      "2027 order confirmed\n\n12 months of good hair days\n52 weekends worth remembering\n365 little wins\n\nAlready paid for in character development.",
    ],
    [
      "Camera roll",
      "Wishing you a 2027 so good you have to buy more cloud storage by April.",
    ],
    [
      "Plot twist",
      "May the wildest thing you put on your vision board become the most ordinary part of your Tuesday.",
    ],
    [
      "Soft launch",
      "I hope 2027 gives you mornings you don’t rush through, a place that knows your order and someone who saves you the seat by the window.",
    ],
  ],
  [
    [
      "Blessings",
      "May God bless you with good health and a long life. May peace, joy and prosperity always fill your home.",
    ],
    [
      "Mum & Dad",
      "You spent years making our dreams come true. Mum and Dad, this year it’s your turn. We’re right beside you.",
    ],
    [
      "With respect",
      "As the year begins, I bow to touch your feet and ask for your blessings. Your love has guided me every step of the way.",
    ],
    [
      "Grandparents",
      "I still remember the stories you told me as a child. This year, I want to sit beside you and hear the stories of your own childhood.",
    ],
    [
      "Good health",
      "May you wake up with a spring in your step and end each day surrounded by those you love. Wishing you good health and a happy heart.",
    ],
    [
      "From afar",
      "You were the first person I thought of as the year turned. Until I can visit, I’m sending you my love and a warm pranam from afar.",
    ],
  ],
] as const;
