"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const appSource = fs.readFileSync("app.js", "utf8");

function loadSection(startMarker, endMarker, additions = {}) {
  const start = appSource.indexOf(startMarker);
  const end = appSource.indexOf(endMarker, start);
  assert.notEqual(start, -1, "start marker exists: " + startMarker);
  assert.notEqual(end, -1, "end marker exists: " + endMarker);
  const context = {
    console,
    Date,
    Math,
    JSON,
    Array,
    Set,
    String,
    Object,
    Number,
    Blob,
    ...additions
  };
  vm.createContext(context);
  vm.runInContext(appSource.slice(start, end), context);
  return context;
}

test("safe storage reads fallback and rejects malformed project records", () => {
  const values = new Map([
    ["projects", JSON.stringify([
      { id: "1", title: "Valid", kind: "Story", content: "Text" },
      { id: 2, title: "Invalid ID", kind: "Story", content: "Text" },
      null
    ])]
  ]);
  const context = loadSection("// SAFE STORAGE", "// NOTIFICATION", {
    STORAGE_KEY: "projects",
    localStorage: {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, value)
    },
    showToast: () => {}
  });

  assert.equal(context.readStorage("missing", "fallback"), "fallback");
  assert.equal(context.loadProjects().length, 1);
  assert.equal(context.loadProjects()[0].id, "1");
});

test("safe storage handles browser storage exceptions without throwing", () => {
  const context = loadSection("// SAFE STORAGE", "// NOTIFICATION", {
    localStorage: {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); }
    },
    showToast: () => {}
  });

  assert.equal(context.readStorage("key", "fallback"), "fallback");
  assert.equal(context.writeStorage("key", "value"), false);
  assert.deepEqual(Array.from(context.loadProjects()), []);
});

test("backup import merges valid projects and skips existing and duplicate IDs", async () => {
  let saved;
  const notices = [];
  let context;
  context = loadSection("async function importBackup(event)", "// CLEAR PROJECT DATA", {
    projects: [{ id: "existing", title: "Existing", kind: "Story", content: "Keep" }],
    saveProjects() { saved = context.projects; return true; },
    renderProjects() {},
    showToast: (message) => notices.push(message),
    Date,
    Math
  });
  const payload = {
    projects: [
      { id: "existing", title: "Duplicate existing", kind: "Story", content: "Skip" },
      { id: "new-1", title: "New one", kind: "Story", content: "A" },
      { id: "new-1", title: "Duplicate in file", kind: "Story", content: "B" },
      { id: "new-2", title: "New two", kind: "Audio", content: "C" },
      { id: "bad", title: "Bad", kind: "Audio", content: 42 }
    ]
  };
  const event = { target: { files: [{ size: 100, text: async () => JSON.stringify(payload) }], value: "selected" } };

  await context.importBackup(event);
  assert.deepEqual(Array.from(context.projects, (item) => item.id), ["new-1", "new-2", "existing"]);
  assert.equal(saved.length, 3);
  assert.equal(event.target.value, "");
  assert.match(notices.at(-1), /2 proyek berhasil diimpor/);
});

test("backup import rolls back in-memory changes when storage save fails", async () => {
  const original = [{ id: "old", title: "Old", kind: "Story", content: "Keep" }];
  const context = loadSection("async function importBackup(event)", "// CLEAR PROJECT DATA", {
    projects: original,
    saveProjects: () => false,
    renderProjects() {},
    showToast() {}
  });
  const event = { target: { files: [{ size: 20, text: async () => JSON.stringify({
    projects: [{ id: "new", title: "New", kind: "Story", content: "Text" }]
  }) }], value: "selected" } };

  await context.importBackup(event);
  assert.deepEqual(Array.from(context.projects, (item) => item.id), ["old"]);
  assert.equal(event.target.value, "");
});

test("backup import rejects oversized and invalid backup files safely", async (t) => {
  const context = loadSection("async function importBackup(event)", "// CLEAR PROJECT DATA", {
    projects: [],
    saveProjects: () => true,
    renderProjects() {},
    showToast() {}
  });

  await t.test("oversized file", async () => {
    const event = { target: { files: [{ size: 10 * 1024 * 1024 + 1, text: async () => "{}" }], value: "x" } };
    await context.importBackup(event);
    assert.equal(event.target.value, "");
    assert.equal(context.projects.length, 0);
  });

  await t.test("invalid JSON", async () => {
    const event = { target: { files: [{ size: 10, text: async () => "not-json" }], value: "x" } };
    await context.importBackup(event);
    assert.equal(event.target.value, "");
    assert.equal(context.projects.length, 0);
  });
});

test("backup export creates a JSON download with the current project snapshot", async () => {
  let capturedBlob;
  let clicked = false;
  let downloadName = "";
  const context = loadSection("function exportBackup()", "// IMPORT BACKUP", {
    projects: [{ id: "p1", title: "Test", kind: "Story", content: "Hello" }],
    showToast() {},
    URL: {
      createObjectURL(blob) { capturedBlob = blob; return "blob:test"; },
      revokeObjectURL() {}
    },
    document: {
      createElement() {
        return {
          set href(value) {},
          set download(value) { downloadName = value; },
          click() { clicked = true; },
          remove() {}
        };
      },
      body: { appendChild() {} }
    },
    setTimeout() {}
  });

  context.exportBackup();
  assert.equal(clicked, true);
  assert.equal(downloadName, "mona-studio-backup.json");
  const backup = JSON.parse(await capturedBlob.text());
  assert.equal(backup.app, "Mona Studio");
  assert.equal(backup.projects[0].id, "p1");
});
