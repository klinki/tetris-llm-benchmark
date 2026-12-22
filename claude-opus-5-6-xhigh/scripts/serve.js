// Minimal static file server for local development.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 8321;
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_FILES = ["index.html", "style.css", `dist${sep}`];
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    const file = join(pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1)));
    if (!PUBLIC_FILES.some((allowed) => file.startsWith(allowed))) throw new Error("Not public");

    const content = await readFile(join(ROOT, file));
    response.writeHead(200, {
      "Content-Type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(content);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Not found");
  }
});

server.listen(PORT, "localhost", () => {
  console.log(`Tetris is running at http://localhost:${PORT}`);
});
