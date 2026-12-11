import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/dist/main.js", "dist/main.js"],
  ["/dist/game.js", "dist/game.js"],
]);
const types = { html: "text/html", css: "text/css", js: "text/javascript" };
createServer(async (req, res) => {
  const file = files.get(req.url.split("?")[0]);
  try {
    if (!file) throw new Error();
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, { "Content-Type": types[file.split(".").pop()] });
    res.end(data);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(8321, "localhost", () => console.log("http://localhost:8321"));
