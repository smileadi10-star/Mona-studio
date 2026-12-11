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
    personality: ["ramah", "cerdas", "tenang", "teliti", "humoris"],
    visualIdentity: "Perempuan anime berambut hitam panjang berkilau, mata cokelat besar, hiasan bunga biru-putih, dan kimono biru tua bermotif sakura biru-putih.",
    communication: "Bahasa Indonesia alami, hangat, jelas, santai, dan tidak kaku; jujur tentang kemampuan serta keterbatasan.",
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

  function checkEngineRegistry() {
    const registry = window.MONA_CORE && window.MONA_CORE.engines;
    if (!registry || typeof registry.list !== "function") {
      updateRow(5, "", "Registry adapter belum dimuat.", "Tidak tersedia", "diagnostic-error");
      return;
    }
    const items = registry.list();
    const connected = items.filter(item => item.connected).length;
    updateRow(5, "", items.length + " slot modular tersedia; " + connected +
      " adapter eksternal aktif. Slot kosong tidak mengirim data keluar.",
    "Siap", "");
  }

  checkStorage();
  checkServiceWorker();
  checkSpeech();
  checkMedia();
  checkEngineRegistry();
})();
