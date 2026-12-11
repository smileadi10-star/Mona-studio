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
  const context = { console, Date, Math, JSON, Array, Set, String, Object, Number, ...additions };
  vm.createContext(context);
  vm.runInContext(appSource.slice(start, end), context);
  return context;
}

test("Audio and Video save actions store their local drafts", () => {
  const elements = {
    "audio-title": { value: "Naskah pembuka" },
    "audio-script": { value: "Selamat datang di Mona Studio." },
    "video-title": { value: "Petualangan Mona" },
    "video-scenes": { value: "Adegan pertama: hutan sakura." }
  };
  const saved = [];
  const context = loadSection("function handleSaveProject(button)", "// PROJECT DETAILS AND DELETE", {
    $: (id) => elements[id] || null,
    addProject: (...args) => saved.push(args),
    showToast() {}
  });

  context.handleSaveProject({ dataset: { kind: "Audio" } });
  context.handleSaveProject({ dataset: { kind: "Video" } });

  assert.deepEqual(saved[0], ["Audio", "Naskah pembuka", "Selamat datang di Mona Studio."]);
  assert.deepEqual(saved[1], ["Video", "Petualangan Mona", "Adegan pertama: hutan sakura."]);
});

test("Audio and Video AI actions stay safely unavailable when endpoints are blank", async () => {
  const elements = {
    "audio-script": { value: "Naskah uji" },
    "audio-generation-status": { textContent: "" },
    "video-title": { value: "Video uji" },
    "video-scenes": { value: "Adegan uji" },
    "video-generation-status": { textContent: "" }
  };
  let fetchCalled = false;
  const context = {
    window: { MONA_CONFIG: { audioEndpoint: "", videoEndpoint: "" } },
    $: (id) => elements[id] || null,
    fetch: () => { fetchCalled = true; throw new Error("must not call"); }
  };
  vm.createContext(context);
  const audioStart = appSource.indexOf("async function generateAudioFromStudio()");
  const audioEnd = appSource.indexOf("async function requestMonaVideo(input)", audioStart);
  vm.runInContext(appSource.slice(audioStart, audioEnd), context);
  const videoStart = appSource.indexOf("async function generateVideoFromStudio()");
  const videoEnd = appSource.indexOf("function registerMonaVideoAdapter()", videoStart);
  vm.runInContext(appSource.slice(videoStart, videoEnd), context);

  await context.generateAudioFromStudio();
  await context.generateVideoFromStudio();

  assert.match(elements["audio-generation-status"].textContent, /Audio AI belum tersedia/);
  assert.match(elements["video-generation-status"].textContent, /Video AI belum tersedia/);
  assert.equal(fetchCalled, false);
});

test("local media preview rejects a mismatched file type and accepts matching media", () => {
  const listeners = {};
  const input = {
    files: [{ type: "image/png", name: "wrong.png" }],
    value: "selected",
    addEventListener: (name, callback) => { listeners["input:" + name] = callback; }
  };
  const player = {
    src: "",
    hidden: true,
    load() {},
    addEventListener: (name, callback) => { listeners["player:" + name] = callback; }
  };
  const playButton = { disabled: true, textContent: "", addEventListener: (name, callback) => { listeners["button:" + name] = callback; } };
  const status = { textContent: "" };
  let objectUrlCount = 0;
  const context = loadSection("function setupMediaPreview(options)", "// APPLICATION EVENTS", {
    $: (id) => ({ "audio-file": input, "audio-file-preview": player, "audio-file-play": playButton, "audio-file-status": status }[id] || null),
    audioPreviewUrl: "",
    videoPreviewUrl: "",
    URL: {
      createObjectURL: () => "blob:test-" + (++objectUrlCount),
      revokeObjectURL() {}
    }
  });

  context.setupMediaPreview({ inputId: "audio-file", playerId: "audio-file-preview", playButtonId: "audio-file-play", statusId: "audio-file-status", type: "audio" });
  listeners["input:change"]();
  assert.match(status.textContent, /Format file tidak sesuai/);
  assert.equal(input.value, "");

  input.files = [{ type: "audio/mpeg", name: "voice.mp3" }];
  listeners["input:change"]();
  assert.equal(player.src, "blob:test-1");
  assert.equal(player.hidden, false);
  assert.equal(playButton.disabled, false);
  assert.match(status.textContent, /voice.mp3 siap diputar/);
});
