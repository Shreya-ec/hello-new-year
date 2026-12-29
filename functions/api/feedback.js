import { truthSQL, truthRow } from "../../lib/truth.mjs";
import { dayOf, metricsStatement } from "../../lib/insights-data.mjs";
import { countSQL, saveSQL, feedbackRow } from "../../lib/feedback-data.mjs";

const reply = (status) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });
// Best-effort bursts per isolate. No addresses go into D1.
const attempts = new Map();
function overLimit(address) {
  const now = Date.now();
  if (attempts.size >= 1024) {
    for (const [key, entry] of attempts)
      if (entry.until <= now) attempts.delete(key);
    if (attempts.size >= 1024) attempts.delete(attempts.keys().next().value);
  }
  let entry = attempts.get(address);
  if (!entry || entry.until <= now) {
    entry = { until: now + 60000, count: 0 };
    attempts.set(address, entry);
  }
  return ++entry.count > 40;
}

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return reply(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415);
  if (Number(request.headers.get("content-length")) > 4096) return reply(413);
  if (overLimit(request.headers.get("cf-connecting-ip"))) return reply(429);
  let data;
  try {
    const decoder = new TextDecoder();
    let size = 0,
      body = "";
    for await (const bytes of request.body) {
      size += bytes.length;
      if (size > 4096) return reply(413);
      body += decoder.decode(bytes, { stream: true });
    }
    data = JSON.parse(body + decoder.decode());
  } catch {
    return reply(400);
  }
  try {
    if (data?.kind === "metrics") {
      if (new URL(request.url).hostname !== "hellonewyear.pages.dev")
        return reply(403);
      if (
        request.headers.get("Sec-GPC") === "1" ||
        request.headers.get("DNT") === "1"
      )
        return reply(204);
      const statement = metricsStatement(env.DB, data, request.cf?.country);
      if (!statement) return reply(400);
      await statement.run();
    } else if (data?.kind === "truth") {
      if (new URL(request.url).hostname !== "hellonewyear.pages.dev")
        return reply(403);
      const row = truthRow(data, dayOf(Date.now()));
      if (!row) return reply(400);
      await env.DB.prepare(truthSQL)
        .bind(...row)
        .run();
    } else if (data?.kind === "turn") {
      await env.DB.prepare(countSQL).run();
    } else {
      const row = feedbackRow(data);
      if (!row) return reply(400);
      await env.DB.prepare(saveSQL)
        .bind(...row)
        .run();
    }
    return reply(204);
  } catch {
    return reply(503);
  }
}
