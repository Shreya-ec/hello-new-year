// Stable codes only. Never pass a URL, a DOM label or a visitor's text as a key.
export const routes = {
  "/": "home",
  "/reflect": "reflect",
  "/create": "create",
  "/play": "play",
  "/explore": "world",
  "/midnight": "midnight",
  "/reflect/2026-wrapped": "rewind",
  "/reflect/year-end": "rewind",
  "/reflect/gratitude": "rewind",
  "/reflect/memory-museum": "album",
  "/reflect/leave-it": "leave",
  "/create/vision-board": "board",
  "/create/bucket-list": "bucket",
  "/create/future-self": "letter",
  "/create/greeting": "cards",
  "/create/goodies": "prints",
  "/reset": "reset",
  "/play/2027-era": "era",
  "/play/fortune": "fortune",
  "/play/party-games": "party",
  "/play/wish-jar": "jar",
  "/saved/wishes": "saved",
};
export const sections = {
  stories: "reflect",
  dream: "create",
  traditions: "world",
  play: "play",
  "wish-jar": "jar",
  celebrate: "midnight",
};
export const sources = [
  "instagram",
  "linkedin",
  "whatsapp",
  "google",
  "facebook",
  "other",
  "direct",
];
export const screens = ["phone", "tablet", "desktop"];

// Only activities with a defined result can have an unfinished start.
export const measuredActivities = [
  "jar",
  "cards",
  "board",
  "rewind",
  "party",
  "bucket",
  "era",
  "fortune",
  "midnight",
  "world",
  "leave",
  "letter",
  "prints",
  "album",
  "reset",
];
export const issues = ["repeat", "exportFail", "shareFail", "uploadFail"];
export const depths = [25, 50, 75, 100];
