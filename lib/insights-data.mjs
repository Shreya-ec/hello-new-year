import { routes, sections, sources, screens } from "./insight-keys.mjs";
export const dayOf = (ms) => new Date(ms + 19800000).toISOString().slice(0, 10);
const valid = new Set();
for (const page of Object.values(routes))
  for (const group of ["open", "exit", "done", "download", "share"])
    valid.add(group + "_" + page);
for (const part of Object.values(sections)) valid.add("reach_" + part);
for (const [group, size] of Object.entries({
  category: 8,
  theme: 14,
  game: 3,
  tradition: 10,
}))
  for (let n = 0; n < size; n++) valid.add(group + "_" + n);
for (const type of ["new", "return"])
  for (const screen of screens)
    for (const source of sources)
      valid.add(["visit", type, screen, source].join("_"));

// Only fixed counters reach storage. Even a batch with many actions costs one row write.
export function metricsStatement(db, data, country, now = Date.now()) {
  if (
    !data.counts ||
    typeof data.counts !== "object" ||
    Array.isArray(data.counts) ||
    Object.keys(data).length !== 2
  )
    return null;
  const entries = Object.entries(data.counts);
  if (!entries.length || entries.length > 32) return null;
  const counts = {};
  function add(key, n = 1) {
    counts[key] = (counts[key] || 0) + n;
  }
  for (const [key, n] of entries) {
    if (!Number.isSafeInteger(n) || n < 1 || n > 120) return null;
    if (key === "ready") {
      add("loads");
      add("readyTenths", n);
      continue;
    }
    if (key === "seconds") {
      add(key, n);
      continue;
    }
    if (!valid.has(key)) return null;
    if (!key.startsWith("visit_")) {
      add(key, n);
      continue;
    }
    if (counts.visits || n !== 1) return null;
    const [, kind, screen, ref] = key.split("_");
    add("visits");
    add(kind);
    add("screen_" + screen);
    add("ref_" + ref);
    add("hour_" + new Date(now + 19800000).getUTCHours());
    if (/^[A-Z]{2}$/.test(country) && country !== "XX")
      add("country_" + country);
  }
  // All JSON paths are generated from the allowlist above. Bind the values.
  const paths = Object.keys(counts).map((key) => "'$." + key + "'");
  const update = paths
    .map(
      (path) =>
        path +
        ",coalesce(json_extract(counters," +
        path +
        "),0)+json_extract(excluded.counters," +
        path +
        ")",
    )
    .join(",");
  return db
    .prepare(
      "INSERT INTO insights_daily(day,counters) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET counters=json_set(counters," +
        update +
        ")",
    )
    .bind(dayOf(now), JSON.stringify(counts));
}

export const aggregateSQL = [
  "SELECT day,counters FROM insights_daily ORDER BY day DESC",
  "SELECT (SELECT count(*) FROM wish_jars) AS jars,(SELECT count(DISTINCT jar) FROM jar_notes) AS filled",
  "SELECT date(sent/1000,'unixepoch','+330 minutes') AS day,count(*) AS wishes,sum(opened) AS opened FROM jar_notes GROUP BY day ORDER BY day DESC",
  "SELECT date(received/1000,'unixepoch','+330 minutes') AS day,count(*)-count(note) AS hearts,count(note) AS notes FROM feedback GROUP BY day ORDER BY day DESC",
];
