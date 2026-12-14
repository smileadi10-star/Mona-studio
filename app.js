
"use strict";

// ==========================================
// MONA STUDIO - CORE APPLICATION
// ==========================================

const $ = (id) => document.getElementById(id);

const pageNames = {
  dashboard: "Dashboard",
  chat: "Mona Chat",
  image: "Image Studio",
  video: "Video Studio",
  audio: "Audio Studio",
  story: "Story Studio",
  library: "Media Library",
  tools: "SDK & Tools",
  settings: "Pengaturan",
  admin: "Admin Panel"
};

const STORAGE_KEY = "mona-studio-projects-v1";
const MODE_KEY = "mona-studio-mode";

let currentMode = "online";
let projects = [];
let toastTimer = null;

// ==========================================
// SAFE STORAGE
// ==========================================

function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    console.warn("Mona: penyimpanan tidak dapat dibaca.", error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error("Mona: penyimpanan gagal.", error);
    showToast("Penyimpanan gagal. Periksa ruang penyimpanan browser.");
    return false;
  }
}

function loadProjects() {
  try {
    const saved = readStorage(STORAGE_KEY, "[]");
    const data = JSON.parse(saved);

    if (!Array.isArray(data)) return [];

    return data.filter((item) => {
      return item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.kind === "string" &&
        typeof item.content === "string";
    });
  } catch (error) {
    console.warn("Mona: data proyek tidak dapat dibaca.", error);
    return [];
  }
}

// ==========================================
// NOTIFICATION
// ==========================================

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  if (toastTimer) clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    toastTimer = null;
  }, 2800);
}

// ==========================================
// MODE ONLINE / OFFLINE
// ==========================================

function updateConnectionState() {
  const connection = $("connection-state");
  if (!connection) return;

  const connected = navigator.onLine;

  if (currentMode === "online" && connected) {
    connection.textContent = "● Online";
    connection.style.color = "#72d7a6";
  } else if (!connected) {
    connection.textContent = "● Tidak ada internet";
    connection.style.color = "#e9bf79";
  } else {
    connection.textContent = "● Mode Lokal";
    connection.style.color = "#e9bf79";
  }
}

function setMode(mode) {
  currentMode = mode === "offline" ? "offline" : "online";

  writeStorage(MODE_KEY, currentMode);

  const online = currentMode === "online";

  const label = $("mode-label");
  const description = $("mode-description");
  const toggle = $("mode-toggle");

  if (label) {
    label.textContent = online ? "MONA ONLINE" : "MONA OFFLINE";
  }

  if (description) {
    description.textContent = online
      ? "Ruang kerja terhubung internet."
      : "Mode lokal: proyek tersimpan di perangkat.";
  }

  if (toggle) {
    toggle.textContent = online
      ? "Ganti ke Offline"
      : "Ganti ke Online";
  }

  updateConnectionState();

  const imageStatus = $("image-generation-status");
  if (imageStatus && !imageStatus.dataset.generating) {
    imageStatus.textContent = online
      ? (window.MONA_CONFIG?.imageEndpoint ? "Jalur generator gambar tersedia. Siap diuji melalui Mode Online." : "Endpoint generator gambar belum dikonfigurasi.")
      : "Generator gambar memerlukan Mode Online dan koneksi internet.";
  }

  const chatNote = $("chat-local-note");
  if (chatNote) {
    chatNote.textContent = online
      ? "Mode Online: pesan dikirim ke Mona AI Gateway untuk diproses."
      : "Mode Offline: pesan disimpan pada perangkat dan tidak dikirim ke layanan eksternal.";
  }

  window.dispatchEvent(new CustomEvent("mona:modechange", { detail: { mode: currentMode } }));
}

function toggleMode() {
  setMode(currentMode === "online" ? "offline" : "online");
}

// Shared mode API for modules that must respect the app network boundary.
window.MONA_APP_MODE = Object.freeze({
  get: () => currentMode,
  set: setMode
});

// ==========================================
// NAVIGATION
// ==========================================

function navigate(page, syncLocation = true) {
  if (!pageNames[page]) return;
  if (page !== "admin" && typeof window.MONA_ADMIN_LOCK === "function") window.MONA_ADMIN_LOCK();
  const target = $("page-" + page);
  if (!target) {
    console.warn("Mona: halaman tidak ditemukan:", page);
    return;
  }

  document.querySelectorAll(".page").forEach((section) => {
    section.classList.toggle("active", section === target);
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    const selected = button.dataset.page === page;
    button.classList.toggle("active", selected);
    if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  const title = $("page-title");
  if (title) title.textContent = pageNames[page];
  const sidebar = $("sidebar");
  if (sidebar) sidebar.classList.remove("open");
  const menuToggle = $("menu-toggle");
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");

  if (syncLocation && window.history && window.history.replaceState) {
    window.history.replaceState(null, "", "#" + page);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "library") renderProjects();
}

// ==========================================
// PROJECT MANAGEMENT
// ==========================================

function saveProjects() {
  const saved = writeStorage(STORAGE_KEY, JSON.stringify(projects));

  if (saved) {
    renderProjects();
  }

  return saved;
}

function addProject(kind, title, content) {
  const project = {
    id: Date.now().toString() + "-" + Math.random().toString(36).slice(2, 8),
    kind: String(kind),
    title: String(title || "Proyek " + kind),
    content: String(content),
    created: new Date().toISOString()
  };

  projects.unshift(project);

  if (!saveProjects()) {
    projects.shift();
    return;
  }

  showToast("Proyek berhasil disimpan di perangkat.");
  navigate("library");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

function projectMarkup(project) {
  const dateValue = new Date(project.created);
  const date = Number.isNaN(dateValue.getTime())
    ? "Tanggal tidak diketahui"
    : dateValue.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });

  const id = escapeHTML(project.id);
  const title = escapeHTML(project.title);
  const kind = escapeHTML(project.kind);
  const preview = escapeHTML((project.content || "").slice(0, 85));

  return `
    <div class="project-row">
      <div>
        <b>${title}</b>
        <small>${kind} · ${date} · ${preview}</small>
      </div>

      <div class="project-actions">
        <button class="small-button" type="button" data-open="${id}">Lihat</button>
        <button class="small-button delete-button" type="button" data-delete="${id}">Hapus</button>
      </div>
    </div>
  `;
}

function renderProjects() {
  const search = $("project-search");
  const query = search ? search.value.trim().toLowerCase() : "";

  const filtered = projects.filter((project) => {
    const searchable = (
      project.title + " " +
      project.kind + " " +
      project.content
    ).toLowerCase();

    return searchable.includes(query);
  });

  const allProjects = $("all-projects");
  const recentProjects = $("recent-projects");

  if (allProjects) {
    allProjects.innerHTML = filtered.length
      ? filtered.map(projectMarkup).join("")
      : '<div class="empty-state">Tidak ada proyek yang cocok atau belum ada proyek tersimpan.</div>';
  }

  if (recentProjects) {
    recentProjects.innerHTML = projects.length
      ? projects.slice(0, 3).map(projectMarkup).join("")
      : '<div class="empty-state">Belum ada proyek. Simpan ide pertamamu dari salah satu studio.</div>';
  }
}

// ==========================================
// SAVE BUTTONS
// ==========================================

function handleSaveProject(button) {
  const kind = button.dataset.kind;

  let title = "";
  let content = "";

  if (kind === "Gambar") {
    const prompt = $("image-prompt");
    const style = $("image-style");

    const text = prompt ? prompt.value.trim() : "";
    const visualStyle = style ? style.value : "";

    title = "Prompt gambar: " + (text.slice(0, 35) || "Tanpa judul");
    content = text + "\nGaya: " + visualStyle;
  }

  if (kind === "Video") {
    const titleInput = $("video-title");
    const scenes = $("video-scenes");

    title = titleInput ? titleInput.value.trim() : "";
    content = scenes ? scenes.value.trim() : "";
    title = title || "Rencana video";
  }

  if (kind === "Audio") {
    const titleInput = $("audio-title");
    const script = $("audio-script");

    title = titleInput ? titleInput.value.trim() : "";
    content = script ? script.value.trim() : "";
    title = title || "Naskah audio";
  }

  if (kind === "Cerita") {
    const titleInput = $("story-title");
    const story = $("story-content");

    title = titleInput ? titleInput.value.trim() : "";
    content = story ? story.value.trim() : "";
    title = title || "Cerita baru";
  }

  if (!content) {
    showToast("Isi deskripsi terlebih dahulu.");
    return;
  }

  addProject(kind || "Proyek", title, content);
}

// ==========================================
// PROJECT DETAILS AND DELETE
// ==========================================

function handleProjectActions(event) {
  const deleteButton = event.target.closest("[data-delete]");

  if (deleteButton) {
    const id = deleteButton.dataset.delete;
    const previousProjects = projects;

    projects = projects.filter((project) => project.id !== id);

    if (projects.length !== previousProjects.length) {
      if (saveProjects()) {
        showToast("Proyek dihapus.");
      } else {
        projects = previousProjects;
        renderProjects();
      }
    }

    return;
  }

  const openButton = event.target.closest("[data-open]");

  if (openButton) {
    const id = openButton.dataset.open;
    const project = projects.find((item) => item.id === id);

    if (project) {
      alert(project.title + "\n\n" + project.content);
    }
  }
}

// ==========================================
// EXPORT BACKUP
// ==========================================

function exportBackup() {
  try {
    const backup = {
      app: "Mona Studio",
      version: "0.1.0",
      exportedAt: new Date().toISOString(),
      projects: projects
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "mona-studio-backup.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("Cadangan proyek diekspor.");
  } catch (error) {
    console.error("Mona: ekspor gagal.", error);
    showToast("Cadangan gagal diekspor.");
  }
}

// ==========================================
// IMPORT BACKUP
// ==========================================

async function importBackup(event) {
  const file = event.target.files && event.target.files[0];

  if (!file) return;

  try {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Ukuran file terlalu besar.");
    }

    const text = await file.text();
    const backup = JSON.parse(text);

    if (!backup || !Array.isArray(backup.projects)) {
      throw new Error("Format cadangan tidak sesuai.");
    }

    const imported = backup.projects
      .filter((item) => {
        return item &&
          typeof item === "object" &&
          typeof item.title === "string" &&
          typeof item.kind === "string" &&
          typeof item.content === "string";
      })
      .map((item) => ({
        id: typeof item.id === "string"
          ? item.id
          : Date.now().toString() + "-" + Math.random().toString(36).slice(2, 8),
        title: item.title.slice(0, 300),
        kind: item.kind.slice(0, 100),
        content: item.content,
        created: typeof item.created === "string"
          ? item.created
          : new Date().toISOString()
      }));

    if (!imported.length) {
      throw new Error("Tidak ada proyek valid di dalam cadangan.");
    }

    const seenIds = new Set(projects.map((item) => item.id));
    const newProjects = imported.filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    });

    if (!newProjects.length) {
      showToast("Semua proyek dari cadangan sudah ada.");
      return;
    }

    const previousProjects = projects;
    projects = [...newProjects, ...projects];

    if (saveProjects()) {
      showToast(newProjects.length + " proyek berhasil diimpor.");
    } else {
      projects = previousProjects;
      renderProjects();
    }
  } catch (error) {
    console.error("Mona: impor gagal.", error);
    showToast(error.message || "File cadangan tidak valid.");
  } finally {
    event.target.value = "";
  }
}

// ==========================================
// CLEAR PROJECT DATA
// ==========================================

function clearProjectData() {
  const confirmed = confirm(
    "Hapus semua proyek Mona Studio dari browser ini? Ekspor cadangan dahulu jika diperlukan."
  );

  if (!confirmed) return;

  const previousProjects = projects;
  projects = [];

  if (saveProjects()) {
    showToast("Data proyek dihapus.");
  } else {
    projects = previousProjects;
    renderProjects();
  }
}


async function requestMonaImage(input) {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.imageEndpoint;
  if (!endpoint) throw new Error("Backend gambar belum dipasang. Image Studio masih menunggu aktivasi Worker.");
  if (currentMode !== "online" || !navigator.onLine) throw new Error("Aktifkan Mona Online dan periksa koneksi internet.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: input.prompt, steps: 4 })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Permintaan gambar gagal.");
  if (typeof result.dataUrl !== "string" || !result.dataUrl.startsWith("data:image/")) {
    throw new Error("Backend tidak mengembalikan gambar yang valid.");
  }
  return result;
}

async function generateImageFromStudio() {
  const promptInput = $("image-prompt");
  const styleInput = $("image-style");
  const button = $("generate-image");
  const status = $("image-generation-status");
  const panel = $("generated-image-panel");
  const image = $("generated-image");
  const download = $("download-generated-image");
  const prompt = promptInput ? promptInput.value.trim() : "";
  if (!prompt) {
    if (status) status.textContent = "Tulis deskripsi gambar terlebih dahulu.";
    return;
  }
  if (prompt.length > 1800) {
    if (status) status.textContent = "Prompt terlalu panjang. Ringkas menjadi maksimal 1.800 karakter.";
    return;
  }
  if (button) button.disabled = true;
  if (status) status.textContent = "Mona sedang mengirim prompt ke mesin gambar...";
  if (panel) panel.hidden = true;
  try {
    const registry = window.MONA_CORE && window.MONA_CORE.engines;
    const styledPrompt = prompt + ", visual style: " + (styleInput ? styleInput.value : "Anime sinematik");
    const result = registry
      ? await registry.run("image", { prompt: styledPrompt })
      : await requestMonaImage({ prompt: styledPrompt });
    if (image) image.src = result.dataUrl;
    if (download) download.href = result.dataUrl;
    if (panel) panel.hidden = false;
    if (status) status.textContent = "Gambar berhasil dibuat dengan " + (result.model || "mesin gambar Mona") + ". Unduh untuk menyimpan ke perangkat.";
  } catch (error) {
    if (status) status.textContent = error.message || "Gagal membuat gambar. Coba lagi nanti.";
  } finally {
    if (button) button.disabled = false;
  }
}

function registerMonaImageAdapter() {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.imageEndpoint;
  const registry = window.MONA_CORE && window.MONA_CORE.engines;
  if (!endpoint || !registry || registry.get("image").connected) return;
  registry.register("image", { run: requestMonaImage }, "Cloudflare Workers AI · FLUX.1 Schnell");
}
async function requestMonaAudio(input) {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.audioEndpoint;
  if (!endpoint) throw new Error("Backend audio belum dipasang. Mona Audio Engine masih menunggu penyedia TTS.");
  if (currentMode !== "online" || !navigator.onLine) throw new Error("Aktifkan Mona Online dan periksa koneksi internet.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: input.prompt, language: "id", format: "mp3" })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Permintaan audio gagal.");
  const payload = result.result || result;
  let audioUrl = payload.dataUrl || payload.audioUrl || payload.url || "";
  if (!audioUrl && typeof payload.audio === "string" && payload.audio) {
    audioUrl = payload.audio.startsWith("data:audio/")
      ? payload.audio
      : "data:audio/mpeg;base64," + payload.audio;
  }
  if (typeof audioUrl !== "string" || !/^data:audio\/(mpeg|mp3|wav|ogg|webm);base64,/.test(audioUrl) && !/^https:\/\//.test(audioUrl)) {
    throw new Error("Respons penyedia belum berisi audio MP3/base64 atau URL HTTPS yang didukung.");
  }
  return { audioUrl, model: result.model || payload.model || "Penyedia TTS" };
}

async function generateAudioFromStudio() {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.audioEndpoint;
  const scriptInput = $("audio-script");
  const button = $("generate-audio");
  const status = $("audio-generation-status");
  const panel = $("generated-audio-panel");
  const player = $("generated-audio");
  const download = $("download-generated-audio");
  const prompt = scriptInput ? scriptInput.value.trim() : "";
  if (!endpoint) {
    if (status) status.textContent = "Audio AI belum tersedia. Gunakan simpan naskah, suara perangkat, atau impor audio lokal.";
    return;
  }
  if (!prompt) {
    if (status) status.textContent = "Tulis naskah dialog atau narasi terlebih dahulu.";
    return;
  }
  if (prompt.length > 4000) {
    if (status) status.textContent = "Naskah terlalu panjang. Maksimal 4.000 karakter.";
    return;
  }
  if (button) button.disabled = true;
  if (status) status.textContent = "Mona sedang mengirim naskah ke backend audio...";
  if (panel) panel.hidden = true;
  try {
    const registry = window.MONA_CORE && window.MONA_CORE.engines;
    const result = registry
      ? await registry.run("audio", { prompt })
      : await requestMonaAudio({ prompt });
    if (player) {
      player.src = result.audioUrl;
      player.load();
    }
    if (download) download.href = result.audioUrl;
    if (panel) panel.hidden = false;
    if (status) status.textContent = "Audio berhasil dibuat oleh " + result.model + ". Putar atau unduh hasilnya.";
  } catch (error) {
    if (status) status.textContent = error.message || "Gagal membuat audio. Coba lagi nanti.";
  } finally {
    if (button) button.disabled = false;
  }
}

async function requestMonaVideo(input) {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.videoEndpoint;
  if (!endpoint) throw new Error("Backend video belum dipasang. Mona Video Engine masih menunggu penyedia video.");
  if (currentMode !== "online" || !navigator.onLine) throw new Error("Aktifkan Mona Online dan periksa koneksi internet.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: input.prompt, format: "mp4", duration: 5, aspectRatio: "16:9" })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Permintaan video gagal.");
  const payload = result.result || result;
  let videoUrl = payload.dataUrl || payload.videoUrl || payload.url || "";
  if (!videoUrl && typeof payload.video === "string" && payload.video) {
    videoUrl = payload.video.startsWith("data:video/")
      ? payload.video
      : "data:video/mp4;base64," + payload.video;
  }
  if (typeof videoUrl !== "string" || !/^data:video\/(mp4|webm);base64,/.test(videoUrl) && !/^https:\/\//.test(videoUrl)) {
    throw new Error("Respons penyedia belum berisi video MP4/WebM atau URL HTTPS yang didukung.");
  }
  return { videoUrl, model: result.model || payload.model || "Penyedia video" };
}

async function generateVideoFromStudio() {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.videoEndpoint;
  const title = $("video-title");
  const scenes = $("video-scenes");
  const button = $("generate-video");
  const status = $("video-generation-status");
  const panel = $("generated-video-panel");
  const player = $("generated-video");
  const download = $("download-generated-video");
  const prompt = [title && title.value.trim(), scenes && scenes.value.trim()].filter(Boolean).join("\n\n");
  if (!endpoint) {
    if (status) status.textContent = "Video AI belum tersedia. Rencana adegan dan pemutaran video lokal tetap dapat digunakan.";
    return;
  }
  if (!prompt) {
    if (status) status.textContent = "Isi judul atau rencana adegan terlebih dahulu.";
    return;
  }
  if (prompt.length > 4000) {
    if (status) status.textContent = "Arahan video terlalu panjang. Maksimal 4.000 karakter.";
    return;
  }
  if (button) button.disabled = true;
  if (status) status.textContent = "Mona sedang mengirim arahan ke backend video...";
  if (panel) panel.hidden = true;
  try {
    const registry = window.MONA_CORE && window.MONA_CORE.engines;
    const result = registry
      ? await registry.run("video", { prompt })
      : await requestMonaVideo({ prompt });
    if (player) {
      player.src = result.videoUrl;
      player.load();
    }
    if (download) download.href = result.videoUrl;
    if (panel) panel.hidden = false;
    if (status) status.textContent = "Video berhasil dibuat oleh " + result.model + ". Putar atau unduh hasilnya.";
  } catch (error) {
    if (status) status.textContent = error.message || "Gagal membuat video. Coba lagi nanti.";
  } finally {
    if (button) button.disabled = false;
  }
}

function registerMonaVideoAdapter() {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.videoEndpoint;
  const registry = window.MONA_CORE && window.MONA_CORE.engines;
  if (!endpoint || !registry || registry.get("video").connected) return;
  registry.register("video", { run: requestMonaVideo }, "Mona Secure Gateway · Video provider");
}

function syncCreativeAvailability() {
  const audioReady = Boolean(window.MONA_CONFIG && window.MONA_CONFIG.audioEndpoint);
  const videoReady = Boolean(window.MONA_CONFIG && window.MONA_CONFIG.videoEndpoint);
  const audioButton = $("generate-audio");
  const videoButton = $("generate-video");
  const audioStatus = $("audio-generation-status");
  const videoStatus = $("video-generation-status");

  if (audioButton) {
    audioButton.disabled = !audioReady;
    audioButton.textContent = audioReady ? "✦ Generate audio AI" : "Audio AI belum tersedia";
    audioButton.setAttribute("aria-disabled", String(!audioReady));
  }
  if (videoButton) {
    videoButton.disabled = !videoReady;
    videoButton.textContent = videoReady ? "✦ Generate video AI" : "Video AI belum tersedia";
    videoButton.setAttribute("aria-disabled", String(!videoReady));
  }
  if (audioStatus && !audioReady) {
    audioStatus.textContent = "Belum ada penyedia Audio AI/TTS yang dikonfigurasi. Simpan naskah, gunakan suara perangkat, atau impor file audio lokal.";
  }
  if (videoStatus && !videoReady) {
    videoStatus.textContent = "Belum ada penyedia Video AI yang dikonfigurasi. Penyusunan adegan dan pemutaran file video lokal tetap tersedia.";
  }
}

function registerMonaAudioAdapter() {
  const endpoint = window.MONA_CONFIG && window.MONA_CONFIG.audioEndpoint;
  const registry = window.MONA_CORE && window.MONA_CORE.engines;
  if (!endpoint || !registry || registry.get("audio").connected) return;
  registry.register("audio", { run: requestMonaAudio }, "Mona Secure Gateway · TTS provider");
}

// ==========================================
// MONA AUDIO STUDIO - TEXT TO SPEECH
// ==========================================

const audioVoice = $("audio-voice");
const audioSpeak = $("audio-speak");
const audioStop = $("audio-stop");
const audioStatus = $("audio-status");

let monaVoices = [];

function setAudioStatus(message) {
  const status = $("audio-status");
  if (status) status.textContent = message;
}

function loadAudioVoices() {
  if (!audioVoice) return;

  if (!("speechSynthesis" in window)) {
    audioVoice.innerHTML = '<option value="">Suara tidak didukung browser</option>';
    return;
  }

  monaVoices = window.speechSynthesis.getVoices();

  const previousValue = audioVoice.value;

  audioVoice.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Suara bawaan perangkat";
  audioVoice.appendChild(defaultOption);

  monaVoices.forEach((voice, index) => {
    const option = document.createElement("option");

    option.value = String(index);
    option.textContent = voice.name + " (" + voice.lang + ")";

    audioVoice.appendChild(option);
  });

  if (
    previousValue !== "" &&
    Number(previousValue) < monaVoices.length
  ) {
    audioVoice.value = previousValue;
  }
}

function speakAudioScript() {
  const scriptInput = $("audio-script");
  const script = scriptInput ? scriptInput.value.trim() : "";

  if (!script) {
    setAudioStatus("Tulis naskah terlebih dahulu.");
    return;
  }

  if (!("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance !== "function") {
    setAudioStatus("Browser atau perangkat belum mendukung fitur suara.");
    return;
  }

  const synthesis = window.speechSynthesis;

  synthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(script);
  utterance.lang = "id-ID";
  const rateControl = $("audio-rate");
  const pitchControl = $("audio-pitch");
  utterance.rate = rateControl ? Number(rateControl.value) : 0.92;
  utterance.pitch = pitchControl ? Number(pitchControl.value) : 1.04;
  utterance.volume = 1;

  const selectedIndex = audioVoice ? audioVoice.value : "";

  if (selectedIndex !== "") {
    const selectedVoice = monaVoices[Number(selectedIndex)];

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
  }

  utterance.onstart = () => {
    setAudioStatus("Mona sedang membacakan naskah...");
  };

  utterance.onend = () => {
    setAudioStatus("Selesai membacakan naskah.");
  };

  utterance.onerror = (event) => {
    console.warn("Mona TTS:", event.error);
    setAudioStatus("Suara tidak dapat diputar. Periksa mesin suara perangkat.");
  };

  try {
    synthesis.speak(utterance);
    setAudioStatus("Menyiapkan suara Mona...");
  } catch (error) {
    console.error("Mona TTS gagal:", error);
    setAudioStatus("Gagal memulai suara. Coba lagi.");
  }
}

async function copyCanvaScript() {
  const scriptInput = $("audio-script");
  const status = $("canva-copy-status");
  const script = scriptInput ? scriptInput.value.trim() : "";

  if (!script) {
    if (status) status.textContent = "Tulis naskah terlebih dahulu.";
    return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(script);
    } else {
      const temporary = document.createElement("textarea");
      temporary.value = script;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      const copied = document.execCommand("copy");
      temporary.remove();
      if (!copied) throw new Error("Clipboard tidak tersedia");
    }
    if (status) {
      status.textContent = script.length > 1000
        ? "Naskah tersalin. Panjangnya " + script.length + " karakter; bagi menjadi beberapa bagian maksimal sekitar 1.000 karakter di Canva."
        : "Naskah berhasil disalin. Tempelkan di Canva AI Voice.";
    }
  } catch (error) {
    console.warn("Mona: salin naskah Canva gagal.", error);
    if (status) status.textContent = "Gagal menyalin otomatis. Tekan lama naskah lalu pilih Salin.";
  }
}

function stopAudio() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  setAudioStatus("Suara dihentikan.");
}

// ==========================================
// LOCAL AUDIO / VIDEO FILE PREVIEW
// ==========================================

let audioPreviewUrl = null;
let videoPreviewUrl = null;

function setupMediaPreview(options) {
  const input = $(options.inputId);
  const player = $(options.playerId);
  const playButton = $(options.playButtonId);
  const status = $(options.statusId);

  if (!input || !player || !playButton || !status) return;

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;

    if (!file.type || !file.type.startsWith(options.type + "/")) {
      status.textContent = "Format file tidak sesuai.";
      input.value = "";
      return;
    }

    if (options.type === "audio" && audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    if (options.type === "video" && videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }

    const url = URL.createObjectURL(file);
    if (options.type === "audio") audioPreviewUrl = url;
    if (options.type === "video") videoPreviewUrl = url;

    player.src = url;
    player.hidden = false;
    player.load();
    playButton.disabled = false;
    status.textContent = file.name + " siap diputar.";
  });

  playButton.addEventListener("click", async () => {
    if (!player.src) {
      status.textContent = "Pilih file terlebih dahulu.";
      return;
    }

    if (player.paused) {
      try {
        await player.play();
        status.textContent = "Sedang diputar.";
      } catch (error) {
        console.warn("Mona: pemutaran media gagal.", error);
        status.textContent = "Tidak dapat memutar file ini di browser.";
      }
    } else {
      player.pause();
      status.textContent = "Pemutaran dijeda.";
    }
  });

  player.addEventListener("ended", () => {
    status.textContent = "Pemutaran selesai.";
    playButton.textContent = options.type === "audio"
      ? "▶ Putar hasil audio"
      : "▶ Putar hasil video";
  });

  player.addEventListener("play", () => {
    playButton.textContent = options.type === "audio"
      ? "Ⅱ Jeda hasil audio"
      : "Ⅱ Jeda hasil video";
  });

  player.addEventListener("pause", () => {
    playButton.textContent = options.type === "audio"
      ? "▶ Putar hasil audio"
      : "▶ Putar hasil video";
  });
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function bindEvents() {
  document.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      navigate(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(button.dataset.go);
    });
  });

  const modeToggle = $("mode-toggle");
  if (modeToggle) {
    modeToggle.addEventListener("click", toggleMode);
  }

  const settingsMode = $("settings-mode");
  if (settingsMode) {
    settingsMode.addEventListener("click", toggleMode);
  }

  const menuToggle = $("menu-toggle");
  const sidebar = $("sidebar");
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
      const isOpen = sidebar.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
    document.addEventListener("click", (event) => {
      if (!sidebar.classList.contains("open")) return;
      if (sidebar.contains(event.target) || menuToggle.contains(event.target)) return;
      sidebar.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("open")) {
        sidebar.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.focus();
      }
    });
  }

  document.querySelectorAll(".save-project").forEach((button) => {
    button.addEventListener("click", () => {
      handleSaveProject(button);
    });
  });

  const projectSearch = $("project-search");
  if (projectSearch) {
    projectSearch.addEventListener("input", renderProjects);
  }

  document.addEventListener("click", handleProjectActions);

  const exportButton = $("export-data");
  if (exportButton) {
    exportButton.addEventListener("click", exportBackup);
  }

  const settingsExport = $("settings-export");
  if (settingsExport) {
    settingsExport.addEventListener("click", exportBackup);
  }

  const importInput = $("import-data");
  if (importInput) {
    importInput.addEventListener("change", importBackup);
  }

  const clearButton = $("clear-data");
  if (clearButton) {
    clearButton.addEventListener("click", clearProjectData);
  }

  if (audioSpeak) {
    audioSpeak.addEventListener("click", speakAudioScript);
  }

  const generateImageButton = $("generate-image");
  if (generateImageButton) generateImageButton.addEventListener("click", generateImageFromStudio);

  const generateVideoButton = $("generate-video");
  if (generateVideoButton) generateVideoButton.addEventListener("click", generateVideoFromStudio);

  const generateAudioButton = $("generate-audio");
  if (generateAudioButton) generateAudioButton.addEventListener("click", generateAudioFromStudio);

  const canvaCopyButton = $("copy-canva-script");
  if (canvaCopyButton) {
    canvaCopyButton.addEventListener("click", copyCanvaScript);
  }

  const audioScript = $("audio-script");
  const scriptCount = $("audio-script-count");
  if (audioScript && scriptCount) {
    const updateScriptCount = () => {
      scriptCount.textContent = audioScript.value.length.toLocaleString("id-ID") + " karakter";
      scriptCount.classList.remove("over-limit");
    };
    audioScript.addEventListener("input", updateScriptCount);
    updateScriptCount();
  }

  if (audioStop) {
    audioStop.addEventListener("click", stopAudio);
  }

  setupMediaPreview({
    inputId: "audio-file",
    playerId: "audio-file-preview",
    playButtonId: "audio-file-play",
    statusId: "audio-file-status",
    type: "audio"
  });

  setupMediaPreview({
    inputId: "video-file",
    playerId: "video-preview",
    playButtonId: "video-play",
    statusId: "video-status",
    type: "video"
  });
}

// ==========================================
// APPLICATION STARTUP
// ==========================================

function initMonaStudio() {
  const savedMode = readStorage(MODE_KEY, "online");

  currentMode = savedMode === "offline" ? "offline" : "online";
  projects = loadProjects();

  bindEvents();
  registerMonaImageAdapter();
  registerMonaAudioAdapter();
  registerMonaVideoAdapter();
  syncCreativeAvailability();
  setMode(currentMode);
  renderProjects();

  const requestedPage = window.location.hash.replace(/^#/, "");
  if (pageNames[requestedPage]) navigate(requestedPage, false);

  if ("speechSynthesis" in window) {
    loadAudioVoices();

    window.speechSynthesis.onvoiceschanged = loadAudioVoices;
  }

  const rateControl = $("audio-rate");
  const rateValue = $("audio-rate-value");
  const pitchControl = $("audio-pitch");
  const pitchValue = $("audio-pitch-value");

  if (rateControl && rateValue) {
    rateValue.textContent = Number(rateControl.value).toFixed(2) + "×";
    rateControl.addEventListener("input", () => {
      rateValue.textContent = Number(rateControl.value).toFixed(2) + "×";
    });
  }

  if (pitchControl && pitchValue) {
    pitchValue.textContent = Number(pitchControl.value).toFixed(2);
    pitchControl.addEventListener("input", () => {
      pitchValue.textContent = Number(pitchControl.value).toFixed(2);
    });
  }

  window.addEventListener("online", updateConnectionState);
  window.addEventListener("offline", updateConnectionState);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    let updatePromptShown = false;
    let refreshingAfterUpdate = false;

    const showAppUpdatePrompt = (registration) => {
      if (updatePromptShown || !registration.waiting || !navigator.serviceWorker.controller) return;
      updatePromptShown = true;

      const banner = document.createElement("div");
      banner.className = "mona-update-banner";
      banner.setAttribute("role", "status");
      banner.innerHTML = '<span><b>Pembaruan Mona tersedia</b><small>Versi baru siap dipasang.</small></span><button type="button">Perbarui</button>';
      document.body.appendChild(banner);

      banner.querySelector("button").addEventListener("click", () => {
        banner.querySelector("button").disabled = true;
        banner.querySelector("button").textContent = "Memperbarui…";
        registration.waiting.postMessage({ type: "SKIP_WAITING" });
      });
    };

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshingAfterUpdate) return;
      refreshingAfterUpdate = true;
      window.location.reload();
    });

    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./service-worker.js", { updateViaCache: "none" })
        .then((registration) => {
          if (registration.waiting) showAppUpdatePrompt(registration);

          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed") showAppUpdatePrompt(registration);
            });
          });

          registration.update().catch(() => {});
        })
        .catch((error) => {
          console.warn("Mona: service worker gagal didaftarkan.", error);
        });
    });
  }
}

if (document.readyState === "loading" || document.readyState === "interactive") {
  document.addEventListener("DOMContentLoaded", initMonaStudio, { once: true });
} else {
  initMonaStudio();
}

// ==========================================
// END OF MONA STUDIO
// ==========================================
