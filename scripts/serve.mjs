import { localJar } from "./jar.mjs";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { openInbox, receiver, inboxView } from "./feedback.mjs";

const { values } = parseArgs({
  options: {
    dev: { type: "boolean" },
    port: { type: "string", short: "p" },
    hostname: { type: "string", short: "H" },
  },
});
const dev = !!values.dev;
const port = Number(values.port || process.env.PORT || (dev ? 3000 : 3177));
const host = values.hostname || (dev ? "127.0.0.1" : "0.0.0.0");
const inboxPort = Number(process.env.INBOX_PORT || port + 1);
const folder = resolve(process.env.INBOX_DIR || ".inbox");
if (folder.startsWith(resolve("out")) || folder.startsWith(resolve("public")))
  throw Error("Use a private inbox folder outside the site.");
if (!dev && !existsSync("out/index.html"))
  throw Error("Build the site first with npm run build.");
const store = openInbox(folder);
const submit = receiver(store);
const jar = localJar(folder);
let handle;
if (dev) {
  const { default: next } = await import("next");
  const app = next({ dev: true, hostname: host, port, webpack: true });
  await app.prepare();
  handle = app.getRequestHandler();
} else {
  const { default: serve } =
    await import("next/dist/compiled/serve-handler/index.js");
  handle = (req, res) =>
    serve(req, res, {
      public: "out",
      directoryListing: false,
      symlinks: false,
      cleanUrls: true,
      trailingSlash: true,
    });
}
const site = createServer((req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/feedback.json") {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    return res.end('{"enabled":true}');
  }
  if (path === "/api/jar") return jar(req, res);
  if (path === "/api/feedback") return submit(req, res);
  return handle(req, res);
});
const inbox = createServer(inboxView(store));
inbox.listen(inboxPort, "127.0.0.1", () =>
  console.log("Private inbox http://127.0.0.1:" + inboxPort + "/"),
);
site.listen(port, host, () =>
  console.log("HELLO 2027 http://localhost:" + port + "/"),
);
