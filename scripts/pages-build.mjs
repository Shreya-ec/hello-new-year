import { cpSync, writeFileSync, rmSync, existsSync } from "node:fs";

// Only the Pages build advertises the feedback receiver. All other paths bypass
// Functions, including images and the generated Next navigation files.
const target = ".pages";
if (existsSync(target)) {
  if (!existsSync(target + "/_routes.json"))
    throw Error("The Pages build directory is occupied.");
  rmSync(target, { recursive: true });
}
cpSync("out", target, { recursive: true });
writeFileSync(target + "/feedback.json", '{"enabled":true}\n');
writeFileSync(
  target + "/_routes.json",
  JSON.stringify({ version: 1, include: ["/api/feedback", "/api/jar"], exclude: [] }),
);
