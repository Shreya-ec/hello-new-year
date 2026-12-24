// Pipe the verifier to Wrangler. Never print the sign-in key or put it in a URL.
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const path = new URL("../.inbox/phone-key.txt", import.meta.url);
if (process.argv.includes("--generate")) {
  mkdirSync(new URL(".", path), { recursive: true, mode: 0o700 });
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const key = Array.from(randomBytes(30), (byte) => alphabet[byte % 32]).join(
    "",
  );
  writeFileSync(path, key.match(/.{5}/g).join("-") + "\n", {
    mode: 0o600,
    flag: "wx",
  });
} else if (process.argv.includes("--verifier") && !process.stdout.isTTY) {
  const key = readFileSync(path, "utf8").replace(/[\s-]/g, "");
  if (!/^[A-HJ-NP-Z2-9]{30}$/.test(key)) throw Error("Invalid key file");
  process.stdout.write(createHash("sha256").update(key).digest("hex"));
} else throw Error("Use --generate or pipe --verifier to Wrangler.");
