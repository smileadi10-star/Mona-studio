"use strict";

/* Mona Core: transparent, local-only capability diagnostics.
 * This module never sends user content or device details to a server.
 */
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

  checkStorage();
  checkServiceWorker();
  checkSpeech();
  checkMedia();
})();
