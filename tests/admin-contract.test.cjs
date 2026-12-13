"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("worker/index.js", "utf8");
const admin = fs.readFileSync("admin.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const recovery = fs.readFileSync("recovery/Code.gs", "utf8");
const recoveryGuide = fs.readFileSync("recovery/README-ID.md", "utf8");
const wrangler = fs.readFileSync("wrangler.toml", "utf8");

test("Admin browser routes match Worker routes", () => {
  for (const route of [
    "/api/admin/status",
    "/api/admin/recovery/request",
    "/api/admin/recovery/verify",
    "/api/admin/backup/email"
  ]) {
    assert.ok(admin.includes(route), "Admin UI route missing: " + route);
    assert.ok(worker.includes(route), "Worker route missing: " + route);
  }
});

test("Admin credentials stay server-side and use separate secrets", () => {
  for (const name of ["ADMIN_API_TOKEN", "ADMIN_SESSION_SECRET", "RECOVERY_SERVICE_URL", "RECOVERY_SERVICE_SECRET"]) {
    assert.ok(worker.includes(name), "Worker configuration missing: " + name);
    assert.ok(wrangler.includes(name), "Wrangler documentation missing: " + name);
    assert.ok(recoveryGuide.includes(name), "Recovery setup guide missing: " + name);
  }
  assert.match(worker, /ADMIN_API_TOKEN[\s\S]{0,300}ADMIN_SESSION_SECRET/);
  assert.match(admin, /Authorization["']?\s*:\s*["']Bearer\s*["']\s*\+/);
  assert.doesNotMatch(admin, /localStorage\.setItem\([^\n]*admin/i);
});

test("Worker and Apps Script agree on recovery and backup actions", () => {
  for (const action of ["request_code", "verify_code", "send_backup"]) {
    assert.ok(worker.includes('"'+action+'"'), "Worker action missing: " + action);
    assert.ok(recovery.includes('"'+action+'"'), "Apps Script action missing: " + action);
  }
  assert.match(recovery, /CODE_TTL_SECONDS\s*=\s*600/);
  assert.match(recovery, /MAX_ATTEMPTS\s*=\s*5/);
  assert.match(recovery, /COOLDOWN_SECONDS\s*=\s*60/);
});

test("Apps Script service errors are normalized for Admin UI", () => {
  for (const code of [
    "NOT_CONFIGURED",
    "RATE_LIMITED",
    "BACKUP_RATE_LIMITED",
    "EMAIL_SEND_FAILED",
    "BACKUP_FETCH_FAILED",
    "BACKUP_TOO_LARGE",
    "BACKUP_SEND_FAILED"
  ]) assert.ok(worker.includes(code), "Worker error mapping missing: " + code);
  assert.match(admin, /RATE_LIMITED:/);
  assert.match(admin, /RECOVERY_SERVICE_UNAVAILABLE:/);
});

test("Source backup explicitly excludes secrets and browser-local data", () => {
  assert.match(recovery, /Cloudflare (?:Worker )?Secrets, kunci Admin, data localStorage\/browser/i);
  assert.match(recoveryGuide, /Cloudflare secrets, kunci Admin, data localStorage\/browser/i);
});


test("Admin status reports configuration honestly without claiming live engine health", () => {
  assert.match(worker, /recoveryService:\s*recoveryConfigured\(env\)/);
  assert.match(worker, /function recoveryConfigured\(env\)/);
  assert.match(admin, /Binding tersedia/);
  assert.match(admin, /admin-recovery-state/);
  assert.match(html, /id="admin-recovery-state"/);
});


test("OTP request is not blocked by session-signing configuration", () => {
  const handler = worker.slice(worker.indexOf("async function handleAdminRecovery"), worker.indexOf("async function adminAuthorized"));
  const requestIndex = handler.indexOf('if(action==="request")');
  const verifyIndex = handler.indexOf('if(action==="verify")');
  const sessionGateIndex = handler.indexOf("ADMIN_SESSION_NOT_CONFIGURED");
  assert.ok(requestIndex >= 0 && verifyIndex > requestIndex, "Recovery request and verify branches must exist in order");
  assert.ok(sessionGateIndex > verifyIndex, "Session signing configuration must be checked only in verify branch");
});


test("Recovery diagnostic probe is non-mutating and distinguishes the connection state", () => {
  assert.match(worker, /url\.pathname === "\/health\/recovery"/);
  assert.match(worker, /recoveryCall\(env, "diagnostic_probe"\)/);
  assert.match(worker, /RECOVERY_ACTION_UNSUPPORTED/);
  assert.match(worker, /"secret_mismatch"/);
  assert.match(worker, /"not_configured"/);
});
