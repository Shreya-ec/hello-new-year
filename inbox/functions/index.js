import { aggregateSQL } from "../../lib/insights-data.mjs";
import { summarize, wrappedHTML } from "../../lib/insight-report.mjs";
import { inboxHTML } from "../../lib/inbox-view.mjs";
import { totalsSQL, notesSQL } from "../../lib/feedback-data.mjs";

const origin = "https://hellonewyear-inbox.pages.dev";
const cookieName = "__Host-inbox";
const lifetime = 12 * 60 * 60;
const encoder = new TextEncoder();
const hex = (bytes) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
async function digest(input) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(input)),
    ),
  );
}
function response(status, body, extra = {}, nonce = "") {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" +
        (nonce ? "; img-src blob:; script-src 'nonce-" + nonce + "'" : ""),
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cross-Origin-Resource-Policy": "same-origin",
      ...extra,
    },
  });
}
function redirect(token = "") {
  return response(303, null, {
    Location: "/",
    "Set-Cookie": `${cookieName}=${token}; Max-Age=${token ? lifetime : 0}; Secure; HttpOnly; Path=/; SameSite=Strict`,
  });
}

// Limit bursts before touching D1. Only a random 150-bit key can start a session.
const failures = new Map();
function throttled(ip) {
  const now = Date.now();
  const last = failures.get(ip);
  if (last && last.until > now) return ++last.count > 8;
  if (failures.size >= 512) failures.delete(failures.keys().next().value);
  failures.set(ip, { count: 1, until: now + 60000 });
  return false;
}
async function serve(request, { DB, INBOX_KEY_HASH }) {
  const url = new URL(request.url);
  if (url.origin !== origin || url.pathname !== "/")
    return response(404, "Not found");
  if (!DB || !/^[0-9a-f]{64}$/.test(INBOX_KEY_HASH))
    return response(503, "Inbox unavailable.");
  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-inbox=([0-9a-f]{64})(?:;|$)/)?.[1];
  // Rotating the key invalidates all existing sessions.
  const sessionHash = (value) => digest(INBOX_KEY_HASH + ":" + value);
  const now = Date.now();
  if (request.method === "POST") {
    if (request.headers.get("origin") !== origin)
      return response(403, "Request denied.");
    if (
      request.headers.get("content-type")?.split(";")[0] !==
      "application/x-www-form-urlencoded"
    )
      return response(415, "Form required.");
    const length = Number(request.headers.get("content-length"));
    if (!length || length > 512) return response(413, "Invalid form.");
    const fields = new URLSearchParams(await request.text());
    if (fields.get("action") === "logout") {
      if (token)
        await DB.prepare("DELETE FROM inbox_sessions WHERE token_hash=?")
          .bind(await sessionHash(token))
          .run();
      return redirect();
    }
    const ip = request.headers.get("cf-connecting-ip");
    if (throttled(ip))
      return response(
        429,
        inboxHTML({ error: "Wait a minute before trying again." }),
        { "Retry-After": "60" },
      );
    const key = (fields.get("key") || "").replace(/[\s-]/g, "").toUpperCase();
    const hash = await digest(key);
    if (
      !crypto.subtle.timingSafeEqual(
        encoder.encode(hash),
        encoder.encode(INBOX_KEY_HASH),
      )
    )
      return response(
        401,
        inboxHTML({ error: "That inbox key didn’t match. Try again." }),
      );
    failures.delete(ip);
    const fresh = hex(crypto.getRandomValues(new Uint8Array(32)));
    await DB.batch([
      DB.prepare(
        "DELETE FROM inbox_sessions WHERE expires<=? OR token_hash=?",
      ).bind(now, token ? await sessionHash(token) : ""),
      DB.prepare(
        "INSERT INTO inbox_sessions (token_hash,expires) VALUES (?,?)",
      ).bind(await sessionHash(fresh), now + lifetime * 1000),
    ]);
    return redirect(fresh);
  }
  if (request.method !== "GET")
    return response(405, "Method not allowed.", { Allow: "GET, POST" });
  if (!token) return response(200, inboxHTML({}));
  const valid = await DB.prepare(
    "SELECT 1 FROM inbox_sessions WHERE token_hash=? AND expires>?",
  )
    .bind(await sessionHash(token), now)
    .first();
  if (!valid) return redirect();
  const filter = url.searchParams.get("range");
  const range = ["1", "7", "30", "all"].includes(filter) ? filter : "7";
  const exportOnly = url.searchParams.get("report") === "wrapped";
  let report;
  try {
    const rows = await DB.batch(aggregateSQL.map((sql) => DB.prepare(sql)));
    report = summarize(
      rows.map((row) => row.results),
      range,
      now,
    );
  } catch {
    // Preserve access to existing feedback if metrics are temporarily unavailable.
    if (exportOnly)
      return response(503, "Report unavailable. Please try again.");
  }
  if (exportOnly) {
    const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
    return response(200, wrappedHTML(report, nonce), {}, nonce);
  }
  if (report) {
    const n = url.searchParams.get("comments");
    const page = /^[1-9]\d{0,6}$/.test(n) ? Number(n) : 1;
    try {
      const [counts, comments] = await DB.batch([
        DB.prepare(
          "SELECT reason,COUNT(*) AS total FROM honest_feedback WHERE day>=? GROUP BY reason",
        ).bind(report.from),
        DB.prepare(
          "SELECT reason,comment FROM honest_feedback WHERE day>=? AND comment<>'' ORDER BY day DESC,rowid DESC LIMIT 11 OFFSET ?",
        ).bind(report.from, (page - 1) * 10),
      ]);
      report.truth = {
        counts: counts.results,
        comments: comments.results,
        showComments: n !== null,
        page,
      };
    } catch {
      // Keep activity reports and existing notes usable during a staged release.
      report.truth = null;
    }
  }
  const p = url.searchParams.get("page");
  const page = /^[1-9]\d{0,6}$/.test(p) ? Number(p) : 1;
  const [counts, notes] = await DB.batch([
    DB.prepare(totalsSQL),
    DB.prepare(notesSQL + "?").bind((page - 1) * 25),
  ]);
  return response(
    200,
    inboxHTML({
      data: { ...counts.results[0], messages: notes.results },
      page,
      report,
      hosted: true,
    }),
  );
}
export async function onRequest({ request, env }) {
  try {
    return await serve(request, env);
  } catch {
    return response(
      503,
      "The inbox is temporarily unavailable. Try again shortly.",
    );
  }
}
