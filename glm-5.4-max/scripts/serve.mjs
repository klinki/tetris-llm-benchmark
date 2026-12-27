// Serves the game at http://localhost:8321. Uses only Node.js built-ins.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = 8321;

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function send(response, status, body) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(body);
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? "/", `http://localhost:${PORT}`);
    const path = join(ROOT, decodeURIComponent(pathname), pathname.endsWith("/") ? "index.html" : "");

    // Only files inside the project may be served.
    if (!path.startsWith(ROOT)) return send(response, 403, "Forbidden");
    const body = await readFile(path);
    response.writeHead(200, {
      "Content-Type": CONTENT_TYPES[extname(path)] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    response.end(body);
  } catch (error) {
    const missing = error.code === "ENOENT" || error.code === "EISDIR" || error.code === "ENOTDIR";
    return send(response, missing ? 404 : 500, missing ? "Not found" : "Server error");
  }
}).listen(PORT, async () => {
  console.log(`TetrisJS is running at http://localhost:${PORT}`);
  try {
    await readFile(join(ROOT, "dist", "main.js"));
  } catch {
    console.log("dist/main.js is missing: run `npm run build` to compile the game.");
  }
});
