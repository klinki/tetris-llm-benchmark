import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { server } from "../server.mjs";

let base;
before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test("server supplies the page and its assets with module-compatible MIME types", async () => {
  for (const [path, type] of [["/", "text/html"], ["/styles.css", "text/css"], ["/dist/main.js", "text/javascript"], ["/favicon.svg", "image/svg+xml"]]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("content-type").startsWith(type));
    assert.ok((await response.text()).length > 0);
  }
});

test("server refuses private files, missing modules, traversal, and write requests", async () => {
  for (const path of ["/package.json", "/src/game.ts", "/node_modules/typescript/package.json", "/dist/missing.js", "/dist/%2e%2e%2fpackage.json", "/%2e%2e%2fREADME.md"]) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
  assert.equal((await fetch(base + "/%ZZ")).status, 400);
  const head = await fetch(base, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});
