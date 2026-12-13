import fs from "node:fs";
// Only the legacy single-file server needs bundling. Cloudflare uses native imports.
const modules = [
  "dist/client/chambers.js",
  "dist/client/siege.js",
  "protocol.js",
  "rooms.js",
];
const source = modules
  .map((path) =>
    fs
      .readFileSync(path, "utf8")
      .replace(/^import [^;]+;\n/gm, "")
      .replace(/^export (?!default )/gm, ""),
  )
  .join("\n");
fs.writeFileSync("dist/server/index.js", source);
