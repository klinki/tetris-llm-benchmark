// Minimal static file server for local play.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 8321;
const ROOT = fileURLToPath(new URL(".", import.meta.url));
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    // Normalizing an absolute path resolves any "..", so it cannot leave ROOT.
    const path = normalize(decodeURIComponent(pathname));
    const file = join(ROOT, path === "/" ? "index.html" : path);
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Not found");
  }
});

server.listen(PORT, "localhost", () => {
  console.log(`Tetris is running at http://localhost:${PORT}`);
});
