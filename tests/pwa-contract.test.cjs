"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("PWA manifest references valid local icons and standalone launch settings", () => {
  const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
  assert.ok(manifest.name);
  assert.ok(manifest.start_url);
  assert.equal(manifest.display, "standalone");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(icon.src.replace(/^\.\//, "")), "missing PWA icon: " + icon.src);
  }
});

test("Service Worker precache list contains existing app shell files", () => {
  const source = fs.readFileSync("service-worker.js", "utf8");
  const match = source.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  assert.ok(match, "APP_SHELL declaration exists");
  const assets = Array.from(match[1].matchAll(/["']\.\/([^"']+)["']/g), (item) => item[1]);
  assert.ok(assets.includes("index.html"));
  assert.ok(assets.includes("app.js"));
  assert.ok(assets.includes("styles.css"));
  for (const asset of assets) {
    assert.ok(fs.existsSync(asset), "missing cached app-shell asset: " + asset);
  }
  assert.match(source, /request\.mode\s*===\s*["']navigate["']/);
  assert.match(source, /caches\.match\(request\)/);
  assert.match(source, /caches\.match\(["']\.\/index\.html["']\)/);
});
