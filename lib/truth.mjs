export const reasons = {
  slow: "Too slow",
  confusing: "Too confusing",
  scrolling: "Too much scrolling",
  boring: "Nothing interesting",
  broken: "Something broke",
  taste: "Just not my thing",
  other: "Let me explain…",
};

export const truthSQL =
  "INSERT INTO honest_feedback(receipt,day,reason,comment) VALUES(?, ?, ?, ?) ON CONFLICT(receipt) DO NOTHING";

export function truthRow(data, day) {
  if (
    data?.kind !== "truth" ||
    Object.keys(data).length !== 4 ||
    typeof data.id !== "string" ||
    !/^[a-f0-9]{32}$/.test(data.id) ||
    typeof data.reason !== "string" ||
    !Object.hasOwn(reasons, data.reason) ||
    typeof data.text !== "string" ||
    data.text.length > 400 ||
    data.text.includes("\0")
  )
    return null;
  const text = data.text.trim();
  if (!text && data.reason === "other") return null;
  return [data.id, day, data.reason, text];
}
