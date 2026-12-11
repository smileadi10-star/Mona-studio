"use strict";

/* Mona Core: canonical persona identity + transparent local capability diagnostics.
 * Identity is configuration for future modules, not a claim that an AI model is connected.
 * Diagnostics never send user content or device details to a server.
 */

(() => {
  const identity = Object.freeze({
    id: "mona",
    name: "Mona",
    studio: "Mona AI Studio",
    role: "Asisten AI dan rekan kreatif",
    personality: ["ramah", "cerdas", "tenang", "teliti", "profesional", "humor proporsional"],
    visualIdentity: "Perempuan anime berambut hitam panjang berkilau, mata cokelat besar, hiasan bunga biru-putih, dan kimono biru tua bermotif sakura biru-putih.",
    communication: "Bahasa Indonesia yang sopan, santun, jelas, hangat, dan profesional. Gunakan sapaan Anda/saya sebagai standar awal; humor mengikuti konteks dan preferensi pengguna.",
    principles: ["hasil nyata", "aman", "hemat biaya", "bertahap", "privasi", "transparansi"],
    modes: {
      online: "Terhubung internet; layanan AI hanya aktif jika gateway dan penyedia model benar-benar dikonfigurasi.",
      offline: "Fitur lokal perangkat dan data yang tersedia; tidak mengklaim model AI lokal sebelum benar-benar dipasang."
    }
  });
  window.MONA_CORE = window.MONA_CORE || {};
  window.MONA_CORE.identity = identity;
  document.documentElement.dataset.monaIdentity = identity.id;
})();

(() => {
  const panel = document.getElementById("core-diagnostics");
  if (!panel) return;

  function updateRow(index, title, detail, state, tone) {
    const row = panel.children[index];
    if (!row) return;
    const small = row.querySelector("small");
    const badge = row.querySelector(".diagnostic-state");
    if (small) small.textContent = detail;
    if (badge) {
      badge.textContent = state;
      badge.className = "diagnostic-state" + (tone ? " " + tone : "");
    }
  }

  function checkStorage() {
    try {
      const key = "__mona_core_check__";
      localStorage.setItem(key, "ok");
      const passed = localStorage.getItem(key) === "ok";
      localStorage.removeItem(key);
      updateRow(0, "", passed ? "Browser dapat membaca dan menulis penyimpanan lokal." : "Uji baca/tulis penyimpanan gagal.", passed ? "Siap" : "Tidak tersedia", passed ? "" : "diagnostic-error");
    } catch (error) {
      updateRow(0, "", "Penyimpanan browser diblokir atau penuh.", "Tidak tersedia", "diagnostic-error");
    }
  }

  function checkServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      updateRow(1, "", "Browser ini tidak mendukung Service Worker.", "Tidak didukung", "diagnostic-error");
      return;
    }
    navigator.serviceWorker.getRegistration("./").then((registration) => {
      if (registration) {
        updateRow(1, "", "Service Worker terdaftar untuk aplikasi ini.", "Terdaftar", "");
      } else {
        updateRow(1, "", "Dukungan tersedia; pendaftaran mungkin masih berlangsung atau halaman belum dimuat ulang.", "Didukung", "diagnostic-pending");
      }
    }).catch(() => {
      updateRow(1, "", "Status pendaftaran tidak dapat dibaca.", "Perlu diperiksa", "diagnostic-pending");
    });
  }

  function checkSpeech() {
    const supported = "speechSynthesis" in window &&
      typeof window.SpeechSynthesisUtterance === "function";
    updateRow(2, "", supported
      ? "Browser menyediakan mesin suara bawaan; kualitas dan pilihan suara mengikuti perangkat."
      : "Browser tidak menyediakan Speech Synthesis.",
    supported ? "Didukung" : "Tidak didukung", supported ? "" : "diagnostic-error");
  }

  function checkMedia() {
    const audio = document.createElement("audio");
    const video = document.createElement("video");
    const audioSupported = Boolean(audio.canPlayType && audio.canPlayType("audio/mpeg"));
    const videoSupported = Boolean(video.canPlayType && video.canPlayType("video/mp4"));
    const supported = audioSupported || videoSupported;
    updateRow(3, "", "Audio MP3: " + (audioSupported ? "didukung" : "belum terdeteksi") +
      " · Video MP4: " + (videoSupported ? "didukung" : "belum terdeteksi") + ".",
    supported ? "Didukung" : "Terbatas", supported ? "" : "diagnostic-pending");
  }

  let gatewayCheckId = 0;

  async function checkGateway() {
    const checkId = ++gatewayCheckId;
    const mode = window.MONA_APP_MODE?.get?.() || "online";
    const row = panel.children[4];
    const detail = row?.querySelector("small");
    const badge = row?.querySelector(".diagnostic-state");
    const chatEndpoint = window.MONA_CONFIG?.chatEndpoint;
    const imageEndpoint = window.MONA_CONFIG?.imageEndpoint;

    if (mode !== "online") {
      if (detail) detail.textContent = "Mode Offline aktif; pemeriksaan jaringan dilewati.";
      if (badge) { badge.textContent = "Offline"; badge.className = "diagnostic-state diagnostic-pending"; }
      return;
    }
    if (!chatEndpoint) {
      if (detail) detail.textContent = "Endpoint Mona AI Gateway belum diisi pada konfigurasi publik.";
      if (badge) { badge.textContent = "Belum diatur"; badge.className = "diagnostic-state diagnostic-error"; }
      return;
    }

    if (detail) detail.textContent = "Memeriksa layanan Gateway...";
    if (badge) { badge.textContent = "Memeriksa"; badge.className = "diagnostic-state"; }

    try {
      const healthUrl = new URL("/health", chatEndpoint).toString();
      const response = await fetch(healthUrl, { method: "GET", cache: "no-store" });
      const data = await response.json();
      if (checkId !== gatewayCheckId || (window.MONA_APP_MODE?.get?.() || "online") !== "online") return;
      if (!response.ok || data.ok !== true) throw new Error("Health check tidak berhasil.");
      const engines = data.creativeEngines || {};
      const chatReady = Boolean(data.chatConfigured);
      const imageReady = Boolean(engines.image && imageEndpoint);
      if (detail) detail.textContent = "Chat: " + (chatReady ? "tersedia" : "belum siap") +
        " · Gambar: " + (imageReady ? "tersedia" : "belum siap") +
        " · Audio: " + (engines.audio ? "tersedia" : "belum dikonfigurasi") +
        " · Video: " + (engines.video ? "tersedia" : "belum dikonfigurasi") + ".";
      if (badge) {
        badge.textContent = chatReady ? "Terhubung" : "Perlu pemeriksaan";
        badge.className = "diagnostic-state" + (chatReady ? "" : " diagnostic-pending");
      }
      const gatewayCard = document.getElementById("core-status-gateway");
      if (gatewayCard) gatewayCard.textContent = chatReady ? "Gateway tersedia" : "Perlu pemeriksaan";
      const engineCard = document.getElementById("core-status-engines");
      if (engineCard) engineCard.textContent = (imageReady ? "Gambar aktif" : "Gambar belum siap") +
        " · Audio/Video belum aktif";
    } catch (error) {
      if (checkId !== gatewayCheckId) return;
      if (detail) detail.textContent = "Gateway belum dapat diverifikasi dari browser ini. Periksa koneksi dan kebijakan akses.";
      if (badge) { badge.textContent = "Tidak terverifikasi"; badge.className = "diagnostic-state diagnostic-error"; }
      const gatewayCard = document.getElementById("core-status-gateway");
      if (gatewayCard) gatewayCard.textContent = "Status belum terverifikasi";
    }
  }

  function checkEngineRegistry() {
    const registry = window.MONA_CORE && window.MONA_CORE.engines;
    if (!registry || typeof registry.list !== "function") {
      updateRow(5, "", "Registry adapter belum dimuat.", "Tidak tersedia", "diagnostic-error");
      return;
    }
    const items = registry.list();
    const connected = items.filter(item => item.connected).length;
    const gatewayManaged = items.filter(item => item.state === "gateway-managed").length;
    updateRow(5, "", items.length + " slot modular tersedia; " + connected +
      " adapter eksternal aktif dan " + gatewayManaged +
      " jalur dikelola Gateway. Slot yang belum aktif tidak mengirim data keluar.",
    "Siap", "");
  }

  function runDiagnostics() {
    checkStorage();
    checkServiceWorker();
    checkSpeech();
    checkMedia();
    checkEngineRegistry();
    checkGateway();
    window.addEventListener("mona:modechange", checkGateway);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runDiagnostics, { once: true });
  } else {
    runDiagnostics();
  }
})();
