import { reportHTML, reportCSS } from "./insight-report.mjs";
function escapeText(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function inboxHTML({
  data,
  report,
  page = 1,
  remote = true,
  hosted = false,
  error = "",
}) {
  const time = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(hosted && { timeZone: "Asia/Kolkata" }),
  });
  const header = `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Developer inbox · HELLO 2027</title>
    <style>
      *{box-sizing:border-box}body{margin:0;background:#faf6ee;color:#241b36;font:16px/1.55 system-ui}
      main{max-width:820px;margin:auto;padding:6vh 5%}
      h1{font:normal clamp(38px,6vw,60px)/1.08 Georgia;letter-spacing:-.035em;margin:.5em 0}
      small,time,a{color:#815121}small{font-weight:bold;letter-spacing:.12em}
      header,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      dl{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;background:#211a36;color:#fff6de;padding:22px}
      @media(min-width:720px){dl{grid-template-columns:repeat(4,1fr)}}
      dd{font:clamp(28px,6vw,38px) Georgia;margin:4px 0 0;overflow-wrap:anywhere}dt,time{font-size:14px}
      article{border-top:1px solid #d4cabb;padding:20px 0}
      article p{white-space:pre-wrap;overflow-wrap:anywhere;margin:.45em 0;font:21px/1.55 Georgia}
      nav{margin:18px 0}a,button{display:inline-flex;align-items:center;min-height:44px}
      input,button{font:inherit;border:1px solid #584b68;padding:10px 16px;border-radius:30px;background:none;color:inherit}
      input{background:white;width:100%;border-radius:8px;margin:8px 0 20px}
      button{cursor:pointer}button:active,.login button{color:#fff6de;background:#211a36}
      :focus-visible{outline:3px solid #915218;outline-offset:3px}
      .login{max-width:500px;padding-top:14vh}.login button{justify-content:center;width:100%}
      ${report ? reportCSS : ""}
      [role=alert]{color:#992525}
    </style>`;
  if (!data)
    return (
      header +
      `<main class="login"><small>HELLO 2027 · PRIVATE</small>
    <h1>Developer inbox</h1>
    <form method="post" action="/">
    <input type="hidden" name="username" autocomplete="username" value="developer">
    <label>Inbox key<input name="key" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required maxlength="80"></label>
    ${error ? '<p role="alert">' + escapeText(error) + "</p>" : ""}
    <button>Sign in</button></form><p>On a shared device, sign out when you’re done.</p></main></html>`
    );
  const range = report ? "&amp;range=" + report.range : "";
  const notesPage = (n) => "/?page=" + n + range + "#notes";
  return (
    header +
    `<main><header><small>HELLO 2027 · ${remote ? "CLOUDFLARE" : "LOCAL ONLY"}</small>
    ${hosted ? '<form action="/" method="post"><button name="action" value="logout">Sign out</button></form>' : ""}</header>
    ${report ? reportHTML(report) : hosted ? "<p>Insights temporarily unavailable.</p>" : ""}
    <section id="notes"><${report ? "h2" : "h1"} class="reportHeading">Notes for the developer</${report ? "h2" : "h1"}>
    <small>ALL TIME</small>
    <dl>${[
      ["Page turns", data.turns],
      ["Responding browsers", data.respondents],
      ["Hearts", data.hearts],
      ["Notes", data.notes],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${Number(v)}</dd></div>`)
      .join("")}</dl>
    <p>Page turns include repeat visits. A browser that sends a heart or note counts once while it keeps its site data.</p>
    <nav><a href="${notesPage(page)}">Refresh inbox</a>${page > 1 ? `<a href="${notesPage(page - 1)}">Newer</a>` : ""}${page * 25 < data.notes ? `<a href="${notesPage(page + 1)}">Older</a>` : ""}</nav>
    ${data.messages.map(({ note, received }) => `<article><time>${time.format(received)}${hosted ? " IST" : ""}</time><p dir="auto">${escapeText(note)}</p></article>`).join("") || "<p>No notes yet. New wishes will appear here.</p>"}
    </section></main></html>`
  );
}
