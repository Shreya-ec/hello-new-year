import { dayOf } from "./insights-data.mjs";
import { reasons } from "./truth.mjs";
import { depths, screens, sources } from "./insight-keys.mjs";

const activities = {
  jar: ["Wish Jar", "jar created or wish delivered"],
  cards: ["Greeting Cards", "card downloaded"],
  board: ["Vision Board", "explicit save"],
  rewind: ["Rewind 2026", "non-empty recap opened"],
  party: ["Party Games", "game finished"],
  bucket: ["Bucket List", "wish added"],
  era: ["Era Quiz", "result reached"],
  fortune: ["Fortune", "card revealed"],
  midnight: ["Midnight", "personal wish saved"],
  world: ["Celebrate", "tradition selected"],
  leave: ["Leave It in 2026", "list revealed"],
  letter: ["Future Self", "letter previewed"],
  prints: ["Digital Goodies", "design downloaded"],
  album: ["Scrapbook", "collage downloaded"],
  reset: ["Guided Reset", "last action marked"],
};
const labels = {
  home: "Cover",
  reflect: "Reflect",
  create: "Create",
  play: "Play",
  saved: "Saved wishes",
  ...Object.fromEntries(
    Object.entries(activities).map(([k, [name]]) => [k, name]),
  ),
};
const topics = {
  game: ["2026 memory quiz", "Would you rather", "Most likely to"],
  category: [
    "Travel",
    "Career",
    "Relationships",
    "Health",
    "Money",
    "Learning",
    "Experiences",
    "Personal growth",
  ],
  theme: [
    "Midnight",
    "Blush",
    "Lavender",
    "Ivory",
    "Berry Pop",
    "Moss & Gold",
    "Satin Bow",
    "Ice Chrome",
    "Air Mail",
    "Pixie Dust",
    "Disco",
    "Sunburst",
    "Lotus & Gold",
    "Marigold",
  ],
  tradition: [
    "Spain",
    "Colombia",
    "Brazil",
    "Japan",
    "Greece",
    "Denmark",
    "Scotland",
    "Italy",
    "Philippines",
    "Netherlands",
  ],
};
const sourceNames = [
  "Instagram",
  "LinkedIn",
  "WhatsApp",
  "Google",
  "Facebook",
  "Other",
  "Direct or unknown",
];
const fmt = (n) => Number(n || 0).toLocaleString("en-IN");
const dayLabel = (s) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const two = (n) => String(n).padStart(2, "0");
const duration = (n) =>
  n >= 60 ? Math.floor(n / 60) + "m " + (n % 60) + "s" : n + "s";
const byCount = (a, b) => b[1] - a[1];
export function summarize(
  [days, inventory, notes, responses],
  range = "7",
  now = Date.now(),
) {
  const today = dayOf(now);
  const from =
    range === "all" ? "" : dayOf(now - (Number(range) - 1) * 86400000);
  const sums = {};
  const timeline = {};
  function row(day) {
    return (timeline[day] ??= {
      day,
      visits: 0,
      wishes: 0,
      notes: 0,
      hearts: 0,
    });
  }
  for (const { day, counters } of days) {
    if (day < from) continue;
    const counts = JSON.parse(counters);
    row(day).visits = counts.visits || 0;
    for (const [k, n] of Object.entries(counts)) sums[k] = (sums[k] || 0) + n;
  }
  const count = (key) => sums[key] || 0;
  const sum = (prefix) =>
    Object.keys(sums)
      .filter((k) => k.startsWith(prefix + "_"))
      .reduce((total, k) => total + sums[k], 0);
  let wishes = 0,
    opened = 0,
    totalWishes = 0,
    hearts = 0,
    messages = 0;
  for (const n of notes) {
    totalWishes += n.wishes;
    if (n.day < from) continue;
    row(n.day).wishes = n.wishes;
    wishes += n.wishes;
    opened += n.opened;
  }
  for (const f of responses) {
    if (f.day < from) continue;
    Object.assign(row(f.day), { hearts: f.hearts, notes: f.notes });
    hearts += f.hearts;
    messages += f.notes;
  }
  const hours = Array.from({ length: 24 }, (_, i) => [
    two(i) + ":00",
    count("hour_" + i),
  ]).sort(byCount);
  const countries = Object.keys(sums)
    .filter((k) => /^country_[A-Z]{2}$/.test(k))
    .map((k) => [k.slice(8), sums[k]])
    .sort(byCount);
  const board = Object.entries(activities)
    .map(([id, [name, goal]]) => ({
      id,
      name,
      goal,
      opens: count("open_" + id),
      done: count("done_" + id),
      downloads: count("download_" + id),
      shares: count("share_" + id),
    }))
    .sort((a, b) => b.opens - a.opens || b.done - a.done);
  const dates = Object.keys(timeline).sort().reverse();
  const best = dates
    .filter((d) => timeline[d].wishes)
    .sort((a, b) => timeline[b].wishes - timeline[a].wishes)[0];
  const trend = Array.from(
    { length: Math.min(7, range === "all" ? 7 : Number(range)) },
    (_, i) => row(dayOf(now - i * 86400000)),
  ).reverse();
  const { jars, filled } = inventory[0];
  return {
    range,
    from,
    count,
    sum,
    today,
    hours,
    board,
    countries,
    trend,
    best,
    dates,
    timeline,
    jars,
    filled,
    wishes,
    opened,
    totalWishes,
    hearts,
    messages,
    first: days.at(-1)?.day,
  };
}
function tiles(pairs) {
  return (
    "<dl>" +
    pairs
      .map(
        ([name, value]) =>
          "<div><dt>" + name + "</dt><dd>" + value + "</dd></div>",
      )
      .join("") +
    "</dl>"
  );
}
function bars(pairs) {
  const items = pairs.filter(([, n]) => n > 0).sort(byCount);
  const max = items[0]?.[1];
  return items.length
    ? items
        .map(
          ([label, n]) =>
            '<div class="bar"><span>' +
            label +
            "</span><b>" +
            fmt(n) +
            '</b><i style="width:' +
            Math.max(1, (100 * n) / max) +
            '%"></i></div>',
        )
        .join("")
    : '<p class="muted">No activity recorded yet.</p>';
}
export function escapeText(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function truthHTML({ truth, range, count, sum, board }) {
  const ratio = (n, total) =>
    total ? Math.round((100 * n) / total) + "%" : "—";
  const rows = Object.entries(reasons).map(([k, label]) => [
    label,
    truth?.counts.find((row) => row.reason === k)?.total || 0,
  ]);
  const replies = rows.reduce((n, row) => n + row[1], 0);
  const closed = count("cover_closed");
  const covers = closed + count("cover_opened");
  const comments = truth?.comments || [];
  const page = truth?.page || 1;
  const pageLink = (n) =>
    "/?range=" + range + "&amp;comments=" + n + "#comments";
  const unfinished = board
    .map(({ id, name }) => {
      const missed = count("unfinished_" + id);
      const starts = missed + count("finished_" + id);
      return { name, missed, starts };
    })
    .filter((a) => a.starts)
    .sort((a, b) => b.missed - a.missed || b.starts - a.starts);
  const byPage = (prefix) =>
    bars(
      Object.entries(labels).map(([k, label]) => [
        label,
        count(prefix + "_" + k),
      ]),
    );
  const problems = [
    ["Rapid repeat taps", "repeat"],
    ["File export errors", "exportFail"],
    ["Sharing errors", "shareFail"],
    ["Photo import errors", "uploadFail"],
  ];
  return `<section id="truth">
    <small>INBOX · ${range === "all" ? "ALL TIME" : range === "1" ? "TODAY" : "LAST " + range + " DAYS"}</small>
    <h2>The Brutal Truth</h2>
    <h3>What visitors told you</h3>
    ${truth === null ? "<p>Feedback temporarily unavailable.</p>" : replies ? `<p>${fmt(replies)} anonymous ${replies === 1 ? "response" : "responses"}</p>${bars(rows)}` : '<p class="muted">No honest feedback yet for this period.</p>'}
    ${
      comments.length || page > 1
        ? `<details id="comments" ${truth?.showComments ? "open" : ""}><summary>Read private comments</summary>
      ${comments
        .slice(0, 10)
        .map(
          ({ reason, comment }) =>
            `<article><b>${Object.hasOwn(reasons, reason) ? reasons[reason] : "Feedback"}</b><p dir="auto">${escapeText(comment)}</p></article>`,
        )
        .join("")}
      <nav>${page > 1 ? `<a href="${pageLink(page - 1)}">Newer comments</a>` : ""}${comments.length > 10 ? `<a href="${pageLink(page + 1)}">Older comments</a>` : ""}</nav></details>`
        : ""
    }
    <h3>Where visitors might have struggled</h3>
    <p class="muted">These are clues. A short visit can mean someone found exactly what they wanted.</p>
    <div class="jarStats">${tiles([
      ["Left in under 5s", fmt(sum("quick"))],
      ["Unturned covers", fmt(closed)],
      ["Unfinished starts", fmt(sum("unfinished"))],
      ["Repeat tap bursts", fmt(sum("repeat"))],
    ])}</div>
    <details><summary>Quick exits and the cover</summary>
      <p>${fmt(sum("quick"))} of ${fmt(sum("departure"))} recorded page departures were under five seconds. Reloads can count. Switching tabs alone doesn’t count.</p>
      ${byPage("quick")}
      <p>${fmt(closed)} of ${fmt(covers)} recorded cover views ended before the page turned. Some mobile browsers close without reporting a departure.</p>
      <h3>Homepage scroll depth</h3>
      ${bars(depths.map((mark) => [mark + "% reached", count("depth_" + mark)]))}
      <p class="muted">Each milestone counts once per homepage view after opening the cover. Menu jumps count too.</p>
    </details>
    <details><summary>Activities left unfinished</summary>
      ${unfinished.length ? `<table><thead><tr><th>Activity</th><th>Starts</th><th>Unfinished</th><th>Rate</th></tr></thead><tbody>${unfinished.map(({ name, starts, missed }) => `<tr><th>${name}</th><td>${fmt(starts)}</td><td>${fmt(missed)}</td><td>${ratio(missed, starts)}</td></tr>`).join("")}</tbody></table>` : "<p>No activity starts recorded yet.</p>"}
      <p class="muted">Counts ended views with a tool button, input or result. A result or download request counts as finished. Visitors may return later. Compare larger samples first.</p>
    </details>
    <details><summary>Phone vs larger screens</summary>
      <table><thead><tr><th>Screen</th><th>Views</th><th>With issues</th><th>Rate</th></tr></thead><tbody>${screens
        .map((key, i) => {
          const n = count("view_" + key),
            flagged = count("trouble_" + key);
          return `<tr><th>${["Phone", "Tablet", "Desktop"][i]}</th><td>${fmt(n)}</td><td>${fmt(flagged)}</td><td>${ratio(flagged, n)}</td></tr>`;
        })
        .join("")}</tbody></table>
      <p class="muted">Views with at least one tap burst or detected error. Screen size is approximate. A burst is three quick taps on the same non-interactive element.</p>
      ${problems.map(([label, key]) => `<h3>${label} · ${fmt(sum(key))}</h3>${sum(key) ? byPage(key) : ""}`).join("")}
      <p class="muted">Includes detected errors preparing files, sharing and importing photos. Cancelling a share does not count. The browser can’t confirm a file reached the device.</p>
    </details>
  </section>`;
}

function graph(trend, first) {
  const max = Math.max(1, ...trend.map((t) => t.visits));
  return (
    '<div class="graph">' +
    trend
      .map(
        (t) =>
          "<div><b>" +
          (first && t.day >= first ? fmt(t.visits) : "—") +
          '</b><i style="height:' +
          Math.max(1, Math.round((t.visits / max) * 92)) +
          'px"></i><span>' +
          dayLabel(t.day) +
          "</span></div>",
      )
      .join("") +
    "</div>"
  );
}
function region(code) {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}
export const reportCSS = `
.insights h1{margin:.4em 0;font-size:clamp(36px,6vw,54px)}
.insights h2, .reportHeading{font:normal clamp(26px,4vw,35px)/1.14 Georgia;margin:0 0 14px;letter-spacing:-.02em}
.insights h3{font-size:1rem;margin:0 0 10px}
.insights p{font-size:.89rem;line-height:1.55;margin:10px 0}
.insights section{padding:24px 0;border-bottom:1px solid #d4cabb}
.insights .overview{background:#221a39;color:#fff8e9;padding:clamp(14px,3vw,26px);border:0}
.overview small{color:#f4d589}
.insights .overview dl{background:none;padding:0;color:inherit;margin:15px 0}
.insights .overview p{color:#ddd4ed;margin-bottom:0}
.insights dl{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 8px}
.insights .jarStats{background:#f1e6ec;color:#402144;padding:16px}
.insights .jarStats dl{background:transparent;color:inherit;padding:0;margin:0}
.insights .jarStats dd{color:#723b60}
#notes{padding-top:24px} #notes dl{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px} @media(min-width:700px){#notes dl{grid-template-columns:repeat(4,minmax(0,1fr))}}
.insights .muted,.metricsHint{color:#60586a}
.insights .periods{gap:4px;justify-content:flex-start;margin:10px 0 16px}
.periods a{justify-content:center;padding:0 clamp(7px,2.6vw,15px);font-size:.875rem;border-radius:30px;text-decoration:none;color:#33203f}
.periods a[aria-current]{background:#251d39;color:white}
.insights .pair{display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}
.insights details{margin:12px 0 0}
.insights summary{min-height:44px;cursor:pointer;padding:.6em 0;font-weight:600}
.insights .bar{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px;font-size:.89rem;padding:5px 0}
.bar i{grid-column:1/-1;background:#86618d;border-radius:4px;height:4px}
.graph{display:flex;gap:6px;justify-content:space-evenly;text-align:center;align-items:end;margin:24px 0 8px}
.graph div{min-width:0;flex:1;font-size:.7rem}
.graph b{overflow-wrap:anywhere;font-weight:550}
.graph i{display:block;margin:6px auto;width:min(68%,34px);background:#edcd91;border-radius:2px 2px 0 0}
.graph span{color:#ece0ff;line-height:1.1;display:block}
.insights table{border-collapse:collapse;width:100%;font-size:.86rem;font-variant-numeric:tabular-nums}
.insights th,.insights td{text-align:right;font-weight:400;border-bottom:1px solid #e4dacc;padding:10px 2px}
.insights thead th{font-weight:650;color:#5e4767;font-size:.78rem}
.insights th:first-child{text-align:left}
.insights td:first-child{text-align:left}
.insights .cta{padding:0 18px;background:#302440;color:white;border-radius:40px;text-decoration:none;font-weight:500}
.insights .jump{margin:8px 0;gap:0 12px;justify-content:flex-start}
#truth h3{margin:18px 0 6px}
#truth article{padding:10px 0}
#truth article p{font:1rem/1.5 system-ui;white-space:pre-wrap;overflow-wrap:anywhere}
#truth details{margin-top:4px}
#truth summary{padding:10px 0}
#truth table{overflow-wrap:anywhere}
#truth td{font-variant-numeric:tabular-nums}
#truth .jarStats{margin:14px 0}
.insights .jump a{font-size:.9rem}
@media(min-width:620px){.insights .pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}.insights dl{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:410px){main{padding:20px 4%}.insights td,.insights th{font-size:.76rem}.insights thead th{font-size:.68rem}.insights .periods a{font-size:.81rem;padding:0 8px}.insights dd{font-size:26px}.graph span{font-size:.63rem}}
`;
export function reportHTML(r) {
  const {
    range,
    count,
    sum,
    hours,
    board,
    countries,
    trend,
    best,
    dates,
    timeline,
    jars,
    filled,
    wishes,
    opened,
    totalWishes,
    hearts,
    messages,
  } = r;
  const visits = count("visits");
  const choices = [
    ["1", "Today"],
    ["7", "7 days"],
    ["30", "30 days"],
    ["all", "All time"],
  ];
  const chart = trend.length > 1 ? graph(trend, r.first) : "";
  const distribution = (names, prefix) =>
    bars(Object.entries(names).map(([k, v]) => [v, count(prefix + "_" + k)]));
  const sectionNames = {
    reflect: "Reflect",
    create: "Create",
    play: "Play",
    world: "Celebrate",
    jar: "Wish Jar",
    midnight: "Midnight",
  };
  const popular = (key, title) =>
    "<div><h3>" + title + "</h3>" + distribution(topics[key], key) + "</div>";
  const activityRows = board.filter(
    (b) => b.opens + b.done + b.downloads + b.shares,
  );
  return `<div class="insights"><h1>Developer insights</h1>
 <nav class="jump"><a href="#truth">The Brutal Truth ↓</a><a href="#notes">Notes ↓</a><a href="#jars">Wish Jar ↓</a><a href="#wrapped">Wrapped ↓</a><a href="/?range=${range}">Refresh</a></nav>
 <nav class="periods" aria-label="Report period">${choices.map(([n, label]) => '<a href="/?range=' + n + '" ' + (range === n ? 'aria-current="page"' : "") + ">" + label + "</a>").join("")}</nav>
 <section class="overview"><small>TRAFFIC · INDIA TIME</small>
 ${tiles([
   ["Visits", fmt(visits)],
   ["New browsers", fmt(count("new"))],
   ["Return visits", fmt(count("return"))],
   [
     "Active / visit",
     visits ? duration(Math.round(count("seconds") / visits)) : "—",
   ],
 ])}
 ${chart}
 <p>${visits ? "Busiest hour starts at " + hours[0][0] + " IST." : "Waiting for visits."} ${sum("open") ? fmt(sum("open")) + " page opens." : ""} ${trend.length > 1 ? "Last seven days. A dash marks dates before tracking." : ""}</p>
 </section>
 <p class="muted">${r.first ? "Traffic measured since " + r.first + "." : "Traffic starts with the first anonymous visit."} New browsers estimate first-time visitors. Visits restart after 30 minutes away. Active time pauses when hidden or idle.</p>
 ${count("loads") ? '<p class="muted">Average time to interactive HTML · ' + (count("readyTenths") / count("loads") / 10).toFixed(1) + "s across " + fmt(count("loads")) + " page loads, capped at 12s.</p>" : ""}
 ${truthHTML(r)}
 <section><h2>What people made</h2>
 <p>${fmt(sum("download"))} downloads requested · ${fmt(sum("share"))} share attempts</p>
 ${activityRows.length ? `<table><thead><tr><th>Activity</th><th>Opens</th><th>Results</th><th>Files</th><th>Shares</th></tr></thead><tbody>${activityRows.map((b) => "<tr><th>" + b.name + "</th>" + [b.opens, b.done, b.downloads, b.shares].map((v) => "<td>" + fmt(v) + "</td>").join("") + "</tr>").join("")}</tbody></table>` : '<p class="muted">Your activity ranking will appear after the first activity opens.</p>'}
 <details><summary>What counts as a result?</summary>
 <p>Opens count visits to an activity page, including repeats. Files count download requests and shares count attempts, including cancellations. A result may also count as a file.</p>
 ${board.map((b) => "<p><b>" + b.name + "</b> · " + b.goal + "</p>").join("")}</details></section>
 <section id="jars"><h2>Wish Jar</h2>
 <div class="jarStats">${tiles([
   ["Current jars", fmt(jars)],
   ["Still empty", fmt(jars - filled)],
   ["Wishes / jar", jars ? (totalWishes / jars).toFixed(1) : "—"],
   ["Wishes held", fmt(totalWishes)],
 ])}</div>
 <p>The current collection excludes deleted jars and wishes. These four totals cover all dates.</p>
 <p><b>${fmt(wishes)}</b> wishes received in this period · <b>${fmt(opened)}</b> of them opened${wishes ? " (" + Math.round((100 * opened) / wishes) + "%)" : ""}.</p>
 ${best ? "<p>Busiest day for wishes · " + best + " · " + fmt(timeline[best].wishes) + "</p>" : ""}</section>
 <section><h2>Where visits came from</h2><div class="pair"><div><h3>Sources</h3>${bars(sources.map((k, i) => [sourceNames[i], count("ref_" + k)]))}</div>
 <div><h3>Screen size</h3>${bars(screens.map((k, i) => [["Phone", "Tablet", "Desktop"][i], count("screen_" + k)]))}</div></div>
 <p class="muted">Apps may hide the source. Screen sizes approximate device types. Countries use Cloudflare’s approximate region at visit start.</p>
 <details><summary>Countries · ${countries.length}</summary>${bars(countries.map(([code, n]) => [region(code), n]))}</details>
 <details><summary>Busiest hours in IST</summary>${bars(hours)}</details></section>
 <section><h2>Where people paused</h2><div class="pair"><div><h3>Home sections reached</h3>${distribution(sectionNames, "reach")}</div><div><h3>Last visible page or section</h3>${distribution(labels, "exit")}</div></div>
 <p class="muted">A section counts once per homepage view. Last visible includes tab switches and phone locks, so this is an estimate of where visitors leave.</p></section>
 <section><h2>Favourites</h2><div class="pair">${popular("game", "Games started")}${popular("theme", "Themes selected")}${popular("category", "Bucket wishes added")}${popular("tradition", "Traditions selected")}</div></section>
 <section><h2>Appreciation</h2><p>${fmt(hearts)} hearts · ${fmt(messages)} notes in this period</p>
 <p>Today · ${fmt(timeline[r.today]?.hearts)} hearts · ${fmt(timeline[r.today]?.notes)} new notes</p>
 <details><summary>Daily activity</summary><table><thead><tr><th>Date</th><th>Visits</th><th>Wishes</th><th>Hearts</th><th>Notes</th></tr></thead><tbody>${dates.map((d) => "<tr><th>" + d + "</th>" + ["visits", "wishes", "hearts", "notes"].map((k) => "<td>" + (k === "visits" && (!r.first || d < r.first) ? "—" : fmt(timeline[d][k])) + "</td>").join("") + "</tr>").join("")}</tbody></table></details></section>
 <section id="wrapped"><h2>Your 2027 Wrapped</h2><p>Preview a keepsake of your selected period. Only totals appear on the image.</p><a class="cta" href="/?report=wrapped&amp;range=${range}">Preview &amp; download</a></section>
 </div>`;
}

// Dedicated export document. Only numbers and fixed labels cross into the image.
export function wrappedHTML(report, nonce) {
  const { range, count, sum, countries, wishes, hearts, today } = report;
  const period = {
    1: "TODAY",
    7: "LAST 7 DAYS",
    30: "LAST 30 DAYS",
    all: "ALL TIME",
  }[range];
  const stats = [
    [count("visits"), "visits"],
    [countries.length, "countries"],
    [wishes, "wishes received"],
    [hearts, "hearts sent"],
    [sum("download"), "download requests"],
    [sum("share"), "share attempts"],
  ];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>Developer Wrapped · HELLO 2027</title><style>
 body{background:#faf6ee;margin:0;color:#241b36;font:16px/1.5 system-ui}main{max-width:460px;padding:18px;margin:auto}a{color:#50366b;display:inline-block;padding:12px 0}svg{display:block;width:100%;height:auto}a[download]{margin-top:18px;background:#211a36;color:#fff8ea;width:100%;border-radius:30px;text-align:center;text-decoration:none}a[hidden]{display:none}
 </style><main><a href="/?range=${range}">← Back to insights</a>
 <svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="HELLO 2027 developer report" width="1080" height="1350" viewBox="0 0 1080 1350">
 <rect width="1080" height="1350" fill="#1c1635"/><path d="M0 0H1080V430Q320 -5 0 455Z" fill="#30244c"/>
 <path d="M0 1230Q540 1050 1080 1240V1350H0Z" fill="#30244c"/>
 <rect x="42" y="42" width="996" height="1266" fill="none" stroke="#d8bc81" stroke-width="2"/>
 <g fill="#f3d893">${[
   [125, 165, 17],
   [931, 309, 26],
   [196, 370, 13],
   [880, 129, 11],
   [245, 106, 7],
   [780, 430, 10],
   [540, 1094, 24],
 ]
   .map(
     ([x, y, r]) =>
       '<path transform="translate(' +
       x +
       " " +
       y +
       ") scale(" +
       r +
       ')" d="M0 -1Q0 0 1 0Q0 0 0 1Q0 0 -1 0Q0 0 0 -1"/>',
   )
   .join("")}</g>
 <g text-anchor="middle" fill="#fff8e8" font-family="Georgia,serif">
 <text x="540" y="158" font-size="34" fill="#f6d88c" letter-spacing="8">HELLO 2027</text>
 <text x="540" y="285" font-size="89">A year we made</text><text x="540" y="382" font-size="98" font-style="italic">together.</text>
 <text x="540" y="470" font-family="sans-serif" font-size="25" letter-spacing="3">${period} · ${today} IST</text>
 ${stats
   .map(([n, label], i) => {
     const x = i % 2 ? 777 : 303,
       y = 612 + Math.floor(i / 2) * 180;
     return (
       '<text x="' +
       x +
       '" y="' +
       y +
       '" font-size="' +
       (fmt(n).length > 7 ? 52 : 78) +
       '" fill="#f7dd97">' +
       fmt(n) +
       '</text><text x="' +
       x +
       '" y="' +
       (y + 49) +
       '" font-size="31" font-family="sans-serif">' +
       label +
       "</text>"
     );
   })
   .join("")}
 <text x="540" y="1192" font-size="43" font-style="italic">Thank you for turning the page.</text><text x="540" y="1256" font-family="sans-serif" font-size="28" letter-spacing="2">hellonewyear.pages.dev</text></g></svg>
 <a id="save" hidden download="HELLO-2027-Wrapped.png">Download PNG</a><p role="status">Preparing your image…</p></main>
 <script nonce="${nonce}">
 const svg=document.querySelector('svg'),statusEl=document.querySelector('[role=status]'),save=document.querySelector('#save');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
 const img=new Image();
 function fallback(){save.href=url;save.download='HELLO-2027-Wrapped.svg';save.textContent='Download SVG';save.hidden=false;statusEl.textContent='PNG unavailable in this browser.'}
 img.onerror=fallback;
 img.onload=()=>{try{
 const c=document.createElement('canvas');c.width=1080;c.height=1350;c.getContext('2d').drawImage(img,0,0);
 c.toBlob(blob=>{if(!blob)return fallback();URL.revokeObjectURL(url);save.href=URL.createObjectURL(blob);save.hidden=false;statusEl.textContent='1080 × 1350 · Totals only. Nothing is posted automatically.'},'image/png');
 }catch{fallback()}};
 img.src=url;
 </script></html>`;
}
