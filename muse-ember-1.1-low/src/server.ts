import * as http from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";
import * as url from "node:url";

const PORT = 8321;
// dist/server.js lives in <root>/dist, so the project root is one level up.
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".png": "image/png",
};

const server = http.createServer((req: any, res: any) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405); res.end(); return;
  }
  let pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  if (pathname === "/") pathname = "/index.html";

  const filePath = path.normalize(path.join(ROOT, pathname));
  const allowed =
    pathname === "/index.html" || pathname === "/style.css" ||
    (pathname.startsWith("/dist/") && pathname.endsWith(".js"));
  if (!allowed || !filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }

  fs.readFile(filePath, (err: any, data: any) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); return; }
    const type = MIME[path.extname(filePath)] ?? "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
    if (req.method === "HEAD") res.end(); else res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`TetrisJS serving at http://localhost:${PORT}`);
});
