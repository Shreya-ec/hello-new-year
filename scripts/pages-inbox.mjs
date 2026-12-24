import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { inboxView } from "./feedback.mjs";
import { notesSQL, totalsSQL } from "../lib/feedback-data.mjs";

// Keep Cloudflare authentication on the developer's machine. The deployed
// Function is write-only. The browser can never supply a SQL statement.
const execute = promisify(execFile);
const local = process.argv.includes("--local");
const store = {
  remote: !local,
  async read(page) {
    if (!Number.isSafeInteger(page) || page < 1) throw Error("Invalid page");
    const { stdout } = await execute(
      process.execPath,
      [
        resolve("node_modules/wrangler/bin/wrangler.js"),
        "d1",
        "execute",
        "hellonewyear-feedback",
        local ? "--local" : "--remote",
        "--json",
        "--command",
        totalsSQL + ";" + notesSQL + (page - 1) * 25 + ";",
      ],
      {
        timeout: 30000,
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: "false",
          WRANGLER_HIDE_BANNER: "true",
          CI: "true",
        },
      },
    );
    const [counts, notes] = JSON.parse(stdout);
    if (!counts?.success || !notes?.success)
      throw Error("Unable to read feedback");
    return { ...counts.results[0], messages: notes.results };
  },
};
const port = Number(process.env.INBOX_PORT || 3180);
createServer(inboxView(store)).listen(port, "127.0.0.1", () =>
  console.log("Private D1 inbox http://127.0.0.1:" + port + "/"),
);
