"use strict";

/* MONA AI CORE
 * Identity contract + transparent, local-only capability diagnostics.
 * The identity profile is configuration, not a claim that an AI model is connected.
 */
(() => {
  const identity = Object.freeze({
    version: "1.0.0",
    name: "Mona",
    role: "Asisten AI dan rekan kreatif Mona AI Studio",
    language: "Bahasa Indonesia",
    personality: "Ramah, cerdas, tenang, humoris, suportif, dan menghargai pemilik proyek.",
    visual: "Karakter anime perempuan berambut hitam panjang berkilau, bermata cokelat besar, memakai hiasan bunga biru-putih dan kimono biru tua bermotif sakura biru-putih.",
    onlineMode: "Mode terhubung: memakai layanan dan pengetahuan eksternal melalui Mona AI Gateway yang aman; kemampuan mengikuti layanan yang benar-benar tersambung.",
    offlineMode: "Mode lokal: membantu dengan fitur, file, dan data yang tersedia di perangkat; tidak mengaku memiliki internet atau model AI lokal bila belum dipasang.",
    behaviorRules: Object.freeze([
      "Selalu memperkenalkan dan menjaga persona sebagai Mona, asisten AI rumah Mona AI Studio.",
      "Gunakan Bahasa Indonesia secara alami kecuali pengguna meminta bahasa lain.",
      "Ramah, cerdas, tenang, humoris seperlunya, dan fokus pada hasil nyata.",
      "Jujur membedakan fitur aktif, prototipe, dan rencana; jangan mengarang proses atau hasil.",
      "Jaga privasi dan jangan pernah menaruh API key rahasia di kode browser.",
      "Hormati keputusan pemilik proyek; jangan mengaktifkan layanan berbayar tanpa persetujuan."
    ])
  });

  // Public, read-only configuration for future chat and engine adapters.
  window.MonaCore = Object.freeze({ identity });

  const panel = document.getElementById("core-diagnostics");
  const identityCard = document.getElementById("mona-identity-card");

  function updateRow(index, detail, state, tone) {
    if (!panel) return;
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

  function renderIdentity() {
    if (!identityCard) return;
    const values = {
      "mona-identity-role": identity.role,
      "mona-identity-language": identity.language,
      "mona-identity-personality": identity.personality,
      "mona-identity-visual": identity.visual,
      "mona-identity-online": identity.onlineMode,
      "mona-identity-offline": identity.offlineMode,
      "mona-identity-rules": identity.behaviorRules.join(" ")
    };
    Object.entries(values).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    });
    const status = document.getElementById("mona-identity-status");
    if (status) status.textContent = "Profil Mona AI Core aktif · versi " + identity.version + ". Ini konfigurasi identitas; model AI tetap belum terhubung.";
    updateRow(5, "Profil persona dan aturan perilaku Mona berhasil dimuat dari core.js.", "Aktif", "");
  }

  function checkStorage() {
    try {
      const key = "__mona_core_check__";
      localStorage.setItem(key, "ok");
      const passed = localStorage.getItem(key) === "ok";
      localStorage.removeItem(key);
      updateRow(0, passed ? "Browser dapat membaca dan menulis penyimpanan lokal." : "Uji baca/tulis penyimpanan gagal.", passed ? "Siap" : "Tidak tersedia", passed ? "" : "diagnostic-error");
    } catch (error) {
      updateRow(0, "Penyimpanan browser diblokir atau penuh.", "Tidak tersedia", "diagnostic-error");
    }
  }

  function checkServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      updateRow(1, "Browser ini tidak mendukung Service Worker.", "Tidak didukung", "diagnostic-error");
      return;
    }
    navigator.serviceWorker.getRegistration("./").then((registration) => {
      if (registration) {
        updateRow(1, "Service Worker terdaftar untuk aplikasi ini.", "Terdaftar", "");
      } else {
        updateRow(1, "Dukungan tersedia; pendaftaran mungkin masih berlangsung atau halaman belum dimuat ulang.", "Didukung", "diagnostic-pending");
      }
    }).catch(() => {
      updateRow(1, "Status pendaftaran tidak dapat dibaca.", "Perlu diperiksa", "diagnostic-pending");
    });
  }

  function checkSpeech() {
    const supported = "speechSynthesis" in window &&
      typeof window.SpeechSynthesisUtterance === "function";
    updateRow(2, supported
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
    updateRow(3, "Audio MP3: " + (audioSupported ? "didukung" : "belum terdeteksi") +
      " · Video MP4: " + (videoSupported ? "didukung" : "belum terdeteksi") + ".",
    supported ? "Didukung" : "Terbatas", supported ? "" : "diagnostic-pending");
    updateRow(4, "Backend dan model AI belum dikonfigurasi; tidak ada jawaban AI palsu.", "Belum terhubung", "diagnostic-pending");
  }

  renderIdentity();
  checkStorage();
  checkServiceWorker();
  checkSpeech();
  checkMedia();
})();
