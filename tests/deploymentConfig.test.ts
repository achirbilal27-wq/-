import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("Firebase browser API key matches the shared App-of-rokaya project configuration", () => {
  const envExample = read("../.env.example");
  const firebaseClient = read("../src/lib/firebaseRest.ts");
  const envKey = envExample.match(/^VITE_FIREBASE_API_KEY="([^"]+)"/m)?.[1];
  const fallbackKey = firebaseClient.match(/VITE_FIREBASE_API_KEY \|\| "([^"]+)"/)?.[1];

  assert.ok(envKey, "Missing VITE_FIREBASE_API_KEY in .env.example");
  assert.ok(fallbackKey, "Missing Firebase API key fallback in firebaseRest.ts");
  assert.equal(fallbackKey, envKey);
});

test("GitHub Pages build does not depend on an externally hosted API URL", () => {
  const workflow = read("../.github/workflows/deploy-pages.yml");
  assert.doesNotMatch(workflow, /VITE_API_BASE_URL/);
  assert.match(workflow, /bun run build/);
});

test("GitHub Pages deployment is triggered from the current default branch", () => {
  const workflow = read("../.github/workflows/deploy-pages.yml");
  assert.ok(workflow.includes("- ROFIA"), "Pages workflow must trigger on ROFIA");
});

test("Quality checks are enabled for pull requests targeting the default branch", () => {
  const qualityWorkflow = read("../.github/workflows/quality.yml");
  assert.ok(qualityWorkflow.includes("- ROFIA"), "Quality workflow must include ROFIA");
});

test("Vite uses the repository project-site path for production GitHub Pages builds", () => {
  const viteConfig = read("../vite.config.ts");
  assert.ok(
    viteConfig.includes("base: process.env.GITHUB_ACTIONS === 'true' ? '/ROFYA-DOC/' : '/'"),
    "Vite base path must match the repository Pages URL"
  );
});

test("bundled platform images respect Vite's deployment base path", () => {
  const platformData = read("../src/data/platformData.ts");
  assert.ok(platformData.includes("import.meta.env.BASE_URL"));
  assert.ok(!platformData.includes('= "/src/assets/images/'));
});
