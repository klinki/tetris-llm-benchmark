// Minimal static file server for local development.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const PORT = 8321;
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};
// Only the files the game needs are reachable.
const SERVED = /^\/(index\.html|style\.css|dist\/\w+\.js)$/;

createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  const file = path === "/" ? "/index.html" : path;
  try {
    if (!SERVED.test(file)) throw new Error("Not served");
    const body = await readFile(new URL(`.${file}`, import.meta.url));
    response.writeHead(200, {
      "Content-Type": CONTENT_TYPES[extname(file)],
      "Cache-Control": "no-cache",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Not found");
  }
}).listen(PORT, "localhost", () => {
  console.log(`Tetris is running at http://localhost:${PORT}`);
});
