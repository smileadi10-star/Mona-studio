"use strict";

/* Admin status UI. The bearer token is held in memory only and never persisted. */
(() => {
  const $ = (id) => document.getElementById(id);
  let activeToken = "";

  const status = (message, isError = false) => {
    const node = $("admin-status");
    if (!node) return;
    node.textContent = message;
    node.style.color = isError ? "#ffadb2" : "#83dff0";
  };

  const setValue = (id, value) => {
    const node = $(id);
    if (node) node.textContent = value;
  };

  const lockPanel = () => {
    activeToken = "";
    const input = $("admin-token");
    if (input) input.value = "";
    const details = $("admin-details");
    if (details) details.hidden = true;
    const lock = $("admin-lock");
    if (lock) lock.disabled = true;
    const connect = $("admin-connect");
    if (connect) connect.disabled = false;
    status("Panel dikunci. Kunci Admin telah dibersihkan dari memori halaman.");
  };

  async function connectAdmin() {
    const input = $("admin-token");
    const button = $("admin-connect");
    const token = input ? input.value.trim() : "";
    if (token.length < 32) {
      status("Kunci belum valid. Gunakan kunci rahasia minimal 32 karakter.", true);
      return;
    }
    if (!navigator.onLine) {
      status("Koneksi internet diperlukan untuk memeriksa akses Admin.", true);
      return;
    }
    const base = window.MONA_CONFIG && window.MONA_CONFIG.chatEndpoint;
    if (!base) {
      status("Alamat Mona AI Gateway belum tersedia.", true);
      return;
    }

    if (button) button.disabled = true;
    status("Memverifikasi kunci Admin…");
    try {
      const response = await fetch(base.replace(/\/$/, "") + "/api/admin/status", {
        method: "GET",
        headers: { "Authorization": "Bearer " + token },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) {
        const messages = {
          ADMIN_AUTH_NOT_CONFIGURED: "Kunci Admin belum dipasang di Cloudflare Worker Secrets.",
          ADMIN_UNAUTHORIZED: "Kunci salah atau akses ditolak."
        };
        status(messages[data.code] || data.error || ("Pemeriksaan gagal (HTTP " + response.status + ")."), true);
        if (response.status === 401) input.value = "";
        return;
      }

      activeToken = token;
      const engines = data.gateway && data.gateway.creativeEngines || {};
      setValue("admin-chat-state", data.gateway && data.gateway.chat ? "Aktif" : "Tidak tersedia");
      setValue("admin-image-state", engines.image ? "Aktif" : "Tidak tersedia");
      setValue("admin-audio-state", engines.audio ? "Aktif" : "Tidak tersedia");
      setValue("admin-video-state", engines.video ? "Aktif" : "Tidak tersedia");
      setValue("admin-users-state", data.admin && data.admin.userManagement ? "Tersedia" : "Belum dibuat");
      setValue("admin-database-state", data.admin && data.admin.persistentDatabase ? "Tersedia" : "Belum dibuat");
      setValue("admin-checked-at", "Pemeriksaan: " + (data.checkedAt || "waktu tidak tersedia"));
      const details = $("admin-details");
      if (details) details.hidden = false;
      const lock = $("admin-lock");
      if (lock) lock.disabled = false;
      status("Akses terverifikasi. Panel hanya menampilkan status baca-saja; pengelolaan pengguna dan database belum tersedia.");
    } catch (error) {
      status("Tidak dapat menghubungi Admin API. Periksa koneksi atau coba lagi.", true);
    } finally {
      if (button) button.disabled = false;
    }
  }

  const connect = $("admin-connect");
  if (connect) connect.addEventListener("click", connectAdmin);
  const lock = $("admin-lock");
  if (lock) lock.addEventListener("click", lockPanel);
  const input = $("admin-token");
  if (input) input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") connectAdmin();
  });
  window.addEventListener("pagehide", () => { activeToken = ""; });
})();
