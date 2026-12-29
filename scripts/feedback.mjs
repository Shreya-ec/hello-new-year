import { truthSQL, truthRow } from "../lib/truth.mjs";
import { dayOf } from "../lib/insights-data.mjs";
import { inboxHTML } from "../lib/inbox-view.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  countSQL,
  saveSQL,
  feedbackRow,
  totalsSQL,
  notesSQL,
} from "../lib/feedback-data.mjs";

export function openInbox(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, "feedback.sqlite"));
  db.exec("PRAGMA busy_timeout=3000;");
  db.exec(
    readFileSync(
      new URL("../migrations/0001_feedback.sql", import.meta.url),
      "utf8",
    ),
  );
  db.exec(
    readFileSync(
      new URL("../migrations/0005_truth.sql", import.meta.url),
      "utf8",
    ),
  );
  const truth = db.prepare(truthSQL);
  const turn = db.prepare(countSQL);
  const save = db.prepare(saveSQL);
  const totals = db.prepare(totalsSQL);
  const notes = db.prepare(notesSQL + "?");
  return {
    add(data) {
      if (data?.kind === "truth") {
        const row = truthRow(data, dayOf(Date.now()));
        if (!row) return false;
        truth.run(...row);
        return true;
      }
      if (data?.kind === "turn") {
        turn.run();
        return true;
      }
      const row = feedbackRow(data);
      if (!row) return false;
      save.run(...row);
      return true;
    },
    read(page = 1) {
      return { ...totals.get(), messages: notes.all((page - 1) * 25) };
    },
    close: () => db.close(),
  };
}

// The public listener accepts submissions only. No inbox route, names, IP
// addresses or individual turn records are written to the database.
export function receiver(store) {
  const attempts = new Map();
  return async (req, res) => {
    const reply = (status) => {
      res.writeHead(status, { "Cache-Control": "no-store" });
      res.end();
    };
    if (req.method !== "POST") return reply(405);
    if (
      req.headers.origin !== "http://" + req.headers.host &&
      req.headers.origin !== "https://" + req.headers.host
    )
      return reply(403);
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return reply(415);
    if (Number(req.headers["content-length"]) > 4096) return reply(413);
    const now = Date.now();
    const key = req.socket.remoteAddress;
    for (const [host, entry] of attempts)
      if (entry.until < now) attempts.delete(host);
    const entry = attempts.get(key) ?? { until: now + 60000, count: 0 };
    attempts.set(key, entry);
    if (++entry.count > 40) return reply(429);
    const chunks = [];
    let bytes = 0;
    let data;
    try {
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 4096) return reply(413);
        chunks.push(chunk);
      }
      data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return reply(400);
    }
    try {
      return reply(store.add(data) ? 204 : 400);
    } catch {
      return reply(503);
    }
  };
}

export function inboxView(store) {
  return async (req, res) => {
    const host = "127.0.0.1:" + req.socket.localPort;
    if (
      req.headers.host !== host ||
      req.method !== "GET" ||
      !/^\/(\?page=\d{1,7})?$/.test(req.url)
    ) {
      res.writeHead(404).end();
      return;
    }
    const page = Math.max(1, Number(req.url.split("=")[1]) || 1);
    let data;
    try {
      data = await store.read(page);
    } catch {
      res
        .writeHead(503, {
          "Content-Type": "text/plain",
          "Cache-Control": "no-store",
        })
        .end(
          "Unable to read the inbox. Check your Cloudflare login and try again.",
        );
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(inboxHTML({ data, page, remote: store.remote }));
  };
}
