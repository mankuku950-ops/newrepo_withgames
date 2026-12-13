import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
fs.writeFileSync(
  "dist/server/index.js",
  read("dist/client/siege.js").replaceAll("export ", "") +
    "\n" +
    read("protocol.js").replace(/^import .*;$/m, "").replaceAll("export ", "") +
    "\n" +
    read("rooms.js"),
);
