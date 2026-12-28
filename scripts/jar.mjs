import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { jarRequest } from "../lib/jar-api.mjs";

// Use the same statements and request checks as Pages, with a local SQLite file.
export function jarDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;");
  db.exec(
    readFileSync(
      new URL("../migrations/0003_wish_jars.sql", import.meta.url),
      "utf8",
    ),
  );
  const DB = {
    prepare(query) {
      const s = db.prepare(query);
      return {
        bind(...args) {
          return {
            first: () => s.get(...args),
            all: () => ({ results: s.all(...args) }),
            run: () => ({ meta: s.run(...args) }),
          };
        },
      };
    },
  };
  return { DB, close: () => db.close() };
}
export function localJar(folder) {
  const { DB } = jarDatabase(join(folder, "wish-jars.sqlite"));
  return async (req, res) => {
    try {
      const request = new Request("http://" + req.headers.host + "/api/jar", {
        method: req.method,
        headers: req.headers,
        body: req.method === "POST" ? Readable.toWeb(req) : undefined,
        duplex: "half",
      });
      const result = await jarRequest(
        request,
        { DB },
        req.socket.remoteAddress,
      );
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(await result.text());
    } catch {
      res.writeHead(400);
      res.end();
    }
  };
}
