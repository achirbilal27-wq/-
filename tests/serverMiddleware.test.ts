import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import { createApp } from "../server";

test("malformed JSON request bodies return HTTP 400", async (t) => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const response = await fetch(`http://127.0.0.1:${address.port}/api/unknown`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Request body contains invalid JSON." });
});

test("GitHub Pages origin is allowed and unrelated origins are rejected", async (t) => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/health`;
  const allowed = await fetch(base, {
    method: "OPTIONS",
    headers: { Origin: "https://achirbilal27-wq.github.io" },
  });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://achirbilal27-wq.github.io");
  const rejected = await fetch(base, {
    method: "OPTIONS",
    headers: { Origin: "https://example.invalid" },
  });
  assert.equal(rejected.status, 403);
});
