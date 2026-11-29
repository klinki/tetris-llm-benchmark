import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT ?? 8321);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

export const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const asset = path === "/" ? "index.html" : path.slice(1);
    const file = resolve(root, asset);
    const publicAsset = ["index.html", "styles.css", "favicon.svg"].includes(asset)
      || (file.startsWith(resolve(root, "dist") + sep) && extname(asset) === ".js");
    if (!file.startsWith(resolve(root) + sep) || !publicAsset) {
      response.writeHead(404).end("Not found");
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": `${types[extname(file)] ?? "application/octet-stream"}; charset=utf-8`,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    const missing = error.code === "ENOENT" || error.code === "EISDIR";
    response.writeHead(missing ? 404 : 400).end(missing ? "Not found" : "Bad request");
  }
});

// Importable for HTTP tests without opening a listener.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, "127.0.0.1", () => console.log(`Tetris is ready at http://localhost:${port}`));
  server.on("error", (error) => {
    console.error(`Could not start Tetris: ${error.message}`);
    process.exitCode = 1;
  });
}
