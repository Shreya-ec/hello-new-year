import { target } from "./time.ts";

const minute = 60000,
  lifetime = 60 * 24 * 60 * minute;
const attempts = new Map();
function limited(key, max, now) {
  let record = attempts.get(key);
  if (!record || record.until <= now) {
    if (attempts.size >= 4096) attempts.delete(attempts.keys().next().value);
    record = { count: 0, until: now + minute };
    attempts.set(key, record);
  }
  return ++record.count > max;
}

function reply(data, status = 200, cookie) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return Response.json(data, { status, headers });
}
const fail = (error, status = 400) => reply({ error }, status);
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(16)));
async function digest(value) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
}
function field(value, limit) {
  if (typeof value !== "string" || value.length > limit) return null;
  return value.trim();
}
const validId = (id) => typeof id === "string" && /^[0-9a-f]{32}$/.test(id);
async function parse(request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  let text = "",
    size = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      return;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function jarRequest(request, env, address, now = Date.now()) {
  const url = new URL(request.url);
  if (request.method !== "POST") return fail("Use the Wish Jar form.", 405);
  if (request.headers.get("origin") !== url.origin)
    return fail("Please reopen the jar on this site.", 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return fail("Invalid form.", 415);
  const data = await parse(request).catch(() => null);
  if (!data || typeof data.action !== "string")
    return fail("Invalid wish jar request.");
  const { action, id } = data;
  const slow = () =>
    fail("A few too many requests. Try again in a minute.", 429);
  if (limited(address, 120, now)) return slow();
  const secure = url.protocol === "https:";
  const cookieName = secure ? "__Secure-helloJar" : "helloJar";
  const cookie = (value) =>
    cookieName +
    "=" +
    value +
    "; HttpOnly; SameSite=Strict; Path=/api/jar; Max-Age=" +
    (value ? lifetime / 1000 : 0) +
    (secure ? "; Secure" : "");
  const token = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((v) => v.startsWith(cookieName + "="))
    ?.split("=")[1];
  const sql = (query, ...args) => env.DB.prepare(query).bind(...args);
  const key = env.JAR_SITE_KEY || "";
  const unavailable = () =>
    fail(
      "This jar isn’t accepting wishes. Check the link with your friend.",
      404,
    );
  try {
    const hash = validId(token) ? await digest(token) : "";
    const owner = hash
      ? await sql(
          `SELECT j.id,j.name,j.opens,j.paused FROM jar_sessions s
      JOIN wish_jars j ON s.jar=j.id WHERE s.token=? AND s.expires>?`,
          hash,
          now,
        ).first()
      : null;
    if (action === "invite" || action === "send") {
      // An invitation never returns inbox data. Only its owner's active
      // session can switch the browser to the private jar, even when paused.
      if (action === "invite" && owner && owner.id === id)
        return reply({ ownJar: true });
      if (!validId(id)) return unavailable();
      const jar = await sql(
        "SELECT name FROM wish_jars WHERE id=? AND paused=0",
        id,
      ).first();
      if (!jar) return unavailable();
      if (action === "invite")
        return reply({ name: jar.name, key, ...(owner && { hasJar: true }) });
    }
    if (action === "send" || action === "create") {
      if (limited(action + ":" + address, action === "create" ? 5 : 15, now))
        return slow();
      if (key || env.JAR_SECRET) {
        if (!key || !env.JAR_SECRET || !field(data.challenge, 2048))
          return fail("Please complete the verification.", 403);
        const result = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            body: new URLSearchParams({
              secret: env.JAR_SECRET,
              response: data.challenge,
            }),
          },
        ).then((r) => r.json());
        if (!result.success || result.hostname !== url.hostname)
          return fail("Please verify again.", 403);
      }
    }
    if (action === "send" || action === "self") {
      const self = action === "self";
      if (self && (!owner || owner.id !== id))
        return fail("Reopen your jar with your private code.", 403);
      const body = field(data.body, 320),
        sender = self ? owner.name : field(data.sender ?? "", 32);
      if (!body || sender === null || !validId(data.note))
        return fail("Write a wish of up to 320 characters.");
      // Recheck the pause and capacity in the write itself. Retrying a tap uses the same note ID.
      const saved = await sql(
        `INSERT OR IGNORE INTO jar_notes(id,jar,body,sender,sent)
        SELECT ?,id,?,?,? FROM wish_jars WHERE id=? AND (paused=0 OR ?=1)
        AND (SELECT COUNT(*) FROM jar_notes WHERE jar=?) < 100`,
        data.note,
        body,
        sender,
        now,
        id,
        Number(self),
        id,
      ).run();
      if (
        !saved.meta.changes &&
        !(await sql(
          "SELECT 1 FROM jar_notes WHERE id=? AND jar=?",
          data.note,
          id,
        ).first())
      )
        return fail(
          self
            ? "Your jar is full. Remove a wish to make room."
            : "This jar is full or paused. Ask your friend to make room.",
          409,
        );
      return reply({ ok: true });
    }

    if (action === "logout") {
      if (hash) await sql("DELETE FROM jar_sessions WHERE token=?", hash).run();
      return reply({ ok: true }, 200, cookie(""));
    }
    if (action === "create" || action === "recover") {
      if (owner) return fail("Sign out of your current jar first.", 409);
      const session = random();
      let jar, code;
      if (action === "create") {
        const name = field(data.name, 32);
        if (!name) return fail("Add a first name or nickname.");
        let opens = 0;
        if (data.zone) {
          if (!field(data.zone, 80)) return fail("Choose a valid time zone.");
          try {
            opens = target(data.zone);
          } catch {
            return fail("Invalid time zone.");
          }
          if (!Number.isFinite(opens) || opens <= now)
            return fail("Midnight has passed. Create an open jar instead.");
        }
        jar = random();
        code = random();
        await sql(
          "INSERT INTO wish_jars(id,name,recovery,opens) VALUES(?,?,?,?)",
          jar,
          name,
          await digest(code),
          opens,
        ).run();
      } else {
        if (limited("recover:" + address, 8, now)) return slow();
        const found =
          validId(data.code) &&
          (await sql(
            "SELECT id FROM wish_jars WHERE recovery=?",
            await digest(data.code),
          ).first());
        if (!found)
          return fail(
            "That code didn’t match a jar. Check the private code and try again.",
            403,
          );
        jar = found.id;
      }
      await sql(
        "DELETE FROM jar_sessions WHERE jar=? AND expires<=?",
        jar,
        now,
      ).run();
      await sql(
        "INSERT INTO jar_sessions(token,jar,expires) VALUES(?,?,?)",
        await digest(session),
        jar,
        now + lifetime,
      ).run();
      return reply({ code, ok: true }, 200, cookie(session));
    }
    if (action === "inbox" && !owner) return reply({ jar: null, key });
    if (!owner || (action !== "inbox" && id !== owner.id))
      return fail("Reopen your jar with your private code.", 403);
    if (action === "inbox") {
      const sealed = owner.opens > now;
      // Do not even select the message text or signatures before the seal opens.
      const notes = sealed
        ? []
        : (
            await sql(
              "SELECT id,body,sender,opened FROM jar_notes WHERE jar=? ORDER BY sent DESC",
              owner.id,
            ).all()
          ).results;
      const count = sealed
        ? (
            await sql(
              "SELECT COUNT(*) AS n FROM jar_notes WHERE jar=?",
              owner.id,
            ).first()
          ).n
        : notes.length;
      return reply({ jar: { ...owner, notes, count, sealed } });
    }
    if (action === "pause" && typeof data.paused === "boolean") {
      await sql(
        "UPDATE wish_jars SET paused=? WHERE id=?",
        Number(data.paused),
        id,
      ).run();
    } else if (action === "deleteJar") {
      await sql("DELETE FROM wish_jars WHERE id=?", id).run();
      return reply({ ok: true }, 200, cookie(""));
    } else if (action === "newCode") {
      const code = random();
      await sql(
        "UPDATE wish_jars SET recovery=? WHERE id=?",
        await digest(code),
        id,
      ).run();
      await sql(
        "DELETE FROM jar_sessions WHERE jar=? AND token<>?",
        id,
        hash,
      ).run();
      return reply({ code });
    } else if (
      (action === "read" || action === "remove") &&
      validId(data.note) &&
      owner.opens <= now
    ) {
      const result = await sql(
        action === "read"
          ? "UPDATE jar_notes SET opened=1 WHERE jar=? AND id=?"
          : "DELETE FROM jar_notes WHERE jar=? AND id=?",
        id,
        data.note,
      ).run();
      if (!result.meta.changes)
        return fail("This note is no longer available.", 404);
    } else return fail("That action is unavailable.", 403);
    return reply({ ok: true });
  } catch {
    return fail("We couldn’t reach the jar. Please try again shortly.", 503);
  }
}
