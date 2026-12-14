import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { pathToFileURL } from "node:url";
import worker from "./dist/server/index.js";
export function localServer() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("drizzle/0000_rooms.sql", "utf8"));
  const DB = {
    prepare(text) {
      const stmt = db.prepare(text);
      return {
        bind(...params) {
          return {
            first() {
              return stmt.get(...params);
            },
            run() {
              return stmt.run(...params);
            },
            all() {
              return stmt.all(...params);
            },
          };
        },
      };
    },
    batch(ops) {
      db.exec("BEGIN");
      try {
        const result = ops.map((s) => ({ results: s.all() }));
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const root = resolve("dist/client");
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".gltf": "model/gltf+json",
  };
  const http = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/api/room") {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const response = await worker.fetch(
          new Request(url, {
            method: req.method,
            headers: req.headers,
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          }),
          { DB },
        );
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
        return;
      }
      if (["/space", "/eldrath"].includes(url.pathname)) {
        res.writeHead(302, { location: url.pathname + "/" });
        return res.end();
      }
      const page = ["/", "/space/", "/eldrath/"].includes(url.pathname)
        ? url.pathname + "index.html"
        : url.pathname;
      const path = resolve(root, "." + page);
      if (!path.startsWith(root + sep)) {
        res.writeHead(403);
        res.end();
        return;
      }
      const bytes = readFileSync(path);
      res.writeHead(200, {
        "content-type": types[extname(path)] || "application/octet-stream",
      });
      res.end(bytes);
    } catch (e) {
      if (e.code !== "ENOENT") console.error(e);
      res.writeHead(e.code === "ENOENT" ? 404 : 500);
      res.end();
    }
  });
  http.on("close", () => db.close());
  return { http, db };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  localServer().http.listen(8000, "127.0.0.1", () =>
    console.log("Quest Lab at http://127.0.0.1:8000"),
  );
