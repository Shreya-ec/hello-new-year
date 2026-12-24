// Shared by the local SQLite receiver and the D1 Pages Function.
export const countSQL =
  "INSERT INTO turns VALUES (2027,1) ON CONFLICT(year) DO UPDATE SET total=total+1";
export const saveSQL =
  "INSERT OR IGNORE INTO feedback (id,visitor,note,received) VALUES (?,?,?,?)";
export const totalsSQL = `SELECT
    COALESCE((SELECT total FROM turns WHERE year=2027),0) AS turns,
    COUNT(DISTINCT visitor) AS respondents,
    COUNT(*)-COUNT(note) AS hearts, COUNT(note) AS notes FROM feedback`;
export const notesSQL =
  "SELECT note,received FROM feedback WHERE note IS NOT NULL ORDER BY received DESC, rowid DESC LIMIT 25 OFFSET ";

const validId = (id) => typeof id === "string" && /^[0-9a-f]{32}$/.test(id);
export function feedbackRow(data) {
  if (!validId(data?.visitor)) return null;
  if (data.kind === "heart")
    return [data.visitor, data.visitor, null, Date.now()];
  if (
    data.kind !== "note" ||
    !validId(data.id) ||
    data.id === data.visitor ||
    typeof data.text !== "string"
  )
    return null;
  const text = data.text.trim();
  if (!text || text.length > 400 || text.includes("\0")) return null;
  return [data.id, data.visitor, text, Date.now()];
}
