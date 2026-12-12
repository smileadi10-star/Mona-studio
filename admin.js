"use strict";

/* Owner-only Admin status UI. Tokens are memory-only and never persisted. */
(() => {
  const $ = (id) => document.getElementById(id);
  let sessionToken = "";

  const apiBase = () => {
    const value = window.MONA_CONFIG && window.MONA_CONFIG.chatEndpoint;
    return typeof value === "string" ? value.replace(/\/$/, "") : "";
  };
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
  const showStatus = (data) => {
    const engines = data.gateway && data.gateway.creativeEngines || {};
    setValue("admin-chat-state", data.gateway && data.gateway.chat ? "Binding tersedia" : "Belum tersedia");
    setValue("admin-image-state", engines.image ? "Binding tersedia" : "Belum tersedia");
    setValue("admin-audio-state", engines.audio ? "Tersedia" : "Belum tersedia");
    setValue("admin-video-state", engines.video ? "Tersedia" : "Belum tersedia");
    setValue("admin-recovery-state", data.admin && data.admin.recoveryService ? "Tersedia" : "Belum dikonfigurasi");
    setValue("admin-users-state", data.admin && data.admin.userManagement ? "Tersedia" : "Belum dibuat");
    setValue("admin-database-state", data.admin && data.admin.persistentDatabase ? "Tersedia" : "Belum dibuat");
    setValue("admin-checked-at", "Pemeriksaan: " + (data.checkedAt || "waktu tidak tersedia"));
    const details = $("admin-details");
    if (details) details.hidden = false;
    const lock = $("admin-lock");
    if (lock) lock.disabled = false;
  };
  async function checkStatus(token) {
    const response = await fetch(apiBase() + "/api/admin/status", {
      method: "GET",
      headers: { "Authorization": "Bearer " + token },
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok !== true) {
      const messages = {
        ADMIN_AUTH_NOT_CONFIGURED: "Kunci Admin belum dipasang di Cloudflare.",
        ADMIN_SESSION_NOT_CONFIGURED: "Sesi Admin belum dikonfigurasi di Cloudflare.",
        ADMIN_UNAUTHORIZED: "Kunci atau sesi Admin tidak valid.",
        RECOVERY_NOT_CONFIGURED: "Layanan pemulihan belum dikonfigurasi."
      };
      if (response.status === 401) {
        sessionToken = "";
        const details = $("admin-details");
        if (details) details.hidden = true;
        const lock = $("admin-lock");
        if (lock) lock.disabled = true;
      }
      throw new Error(messages[data.code] || data.error || ("Pemeriksaan gagal (HTTP " + response.status + ")."));
    }
    sessionToken = token;
    showStatus(data);
    status("Akses terverifikasi. Panel ini masih baca-saja.");
  }
  async function refreshStatus() {
    const button = $("admin-refresh");
    if (!sessionToken) return status("Sesi Admin tidak aktif. Verifikasi akses terlebih dahulu.", true);
    if (button) button.disabled = true;
    status("Memeriksa ulang kondisi layanan Mona…");
    try {
      await checkStatus(sessionToken);
    } catch (error) {
      status(error.message || "Pemeriksaan ulang gagal.", true);
    } finally {
      if (button) button.disabled = false;
    }
  }
  async function connectAdmin() {
    const input = $("admin-token");
    const button = $("admin-connect");
    const token = input ? input.value.trim() : "";
    if (token.length < 32) return status("Kunci belum valid. Gunakan kunci rahasia minimal 32 karakter.", true);
    if (!navigator.onLine) return status("Koneksi internet diperlukan untuk memeriksa akses Admin.", true);
    if (!apiBase()) return status("Alamat Mona AI Gateway belum tersedia.", true);
    if (button) button.disabled = true;
    status("Memverifikasi kunci Admin…");
    try {
      await checkStatus(token);
    } catch (error) {
      status(error.message || "Tidak dapat memverifikasi akses Admin.", true);
    } finally {
      if (input) input.value = "";
      if (button) button.disabled = false;
    }
  }
  async function sendSourceBackup() {
    const button = $("admin-backup-email");
    if (!sessionToken) return status("Sesi Admin tidak aktif. Verifikasi akses terlebih dahulu.", true);
    if (button) button.disabled = true;
    status("Menyiapkan dan mengirim arsip source ke email pemulihan…");
    try {
      const response = await fetch(apiBase() + "/api/admin/backup/email", {
        method: "POST",
        headers: { "Authorization": "Bearer " + sessionToken },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) {
        const messages = {
          BACKUP_RATE_LIMITED: "Backup sudah diminta baru-baru ini. Coba lagi beberapa jam lagi.",
          RECOVERY_NOT_CONFIGURED: "Layanan email backup belum dipasang di Cloudflare.",
          RECOVERY_SERVICE_UNAVAILABLE: "Layanan email backup sedang tidak dapat dihubungi."
        };
        throw new Error(messages[data.code] || data.error || "Pengiriman backup gagal.");
      }
      status("Permintaan backup berhasil. Periksa email pemulihan. Arsip ini berisi source GitHub, bukan secrets atau data browser.");
    } catch (error) {
      status(error.message || "Pengiriman backup gagal.", true);
    } finally {
      if (button) button.disabled = false;
    }
  }
  async function requestRecoveryCode() {
    const button = $("admin-request-code");
    if (!navigator.onLine) return status("Koneksi internet diperlukan untuk pemulihan.", true);
    if (!apiBase()) return status("Alamat Mona AI Gateway belum tersedia.", true);
    if (button) button.disabled = true;
    status("Meminta kode pemulihan…");
    try {
      const response = await fetch(apiBase() + "/api/admin/recovery/request", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) {
        const messages = {
          ADMIN_SESSION_NOT_CONFIGURED: "Sesi Admin belum dikonfigurasi di Cloudflare.",
          RECOVERY_NOT_CONFIGURED: "Layanan email pemulihan belum dipasang di Cloudflare.",
          RATE_LIMITED: "Permintaan terlalu sering. Tunggu sebentar sebelum meminta kode baru.",
          RECOVERY_SERVICE_UNAVAILABLE: "Layanan email pemulihan sedang tidak dapat dihubungi atau gagal mengirim email."
        };
        throw new Error(messages[data.code] || data.error || "Kode pemulihan belum dapat dikirim.");
      }
      status("Permintaan diterima. Periksa email pemulihan. Kode berlaku 10 menit.");
    } catch (error) {
      status(error.message || "Pengiriman kode pemulihan gagal.", true);
    } finally {
      if (button) button.disabled = false;
    }
  }
  async function verifyRecoveryCode() {
    const button = $("admin-verify-code");
    const codeInput = $("admin-recovery-code");
    const code = codeInput ? codeInput.value.trim() : "";
    if (!/^\d{6}$/.test(code)) return status("Masukkan kode enam digit dari email.", true);
    if (!navigator.onLine) return status("Koneksi internet diperlukan untuk pemulihan.", true);
    if (button) button.disabled = true;
    status("Memverifikasi kode pemulihan…");
    try {
      const response = await fetch(apiBase() + "/api/admin/recovery/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }), cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true || !data.sessionToken) throw new Error(data.code === "CODE_EXPIRED" ? "Kode sudah kedaluwarsa. Minta kode baru." : data.error || "Kode tidak valid.");
      if (codeInput) codeInput.value = "";
      await checkStatus(data.sessionToken);
    } catch (error) {
      status(error.message || "Verifikasi pemulihan gagal.", true);
    } finally {
      if (button) button.disabled = false;
    }
  }
  const lockPanel = () => {
    sessionToken = "";
    const input = $("admin-token");
    if (input) input.value = "";
    const code = $("admin-recovery-code");
    if (code) code.value = "";
    const details = $("admin-details");
    if (details) details.hidden = true;
    const lock = $("admin-lock");
    if (lock) lock.disabled = true;
    const connect = $("admin-connect");
    if (connect) connect.disabled = false;
    status("Panel dikunci. Sesi Admin dibersihkan dari memori halaman.");
  };

  $("admin-connect")?.addEventListener("click", connectAdmin);
  $("admin-refresh")?.addEventListener("click", refreshStatus);
  $("admin-request-code")?.addEventListener("click", requestRecoveryCode);
  $("admin-backup-email")?.addEventListener("click", sendSourceBackup);
  $("admin-verify-code")?.addEventListener("click", verifyRecoveryCode);
  $("admin-lock")?.addEventListener("click", lockPanel);
  $("admin-token")?.addEventListener("keydown", (event) => { if (event.key === "Enter") connectAdmin(); });
  $("admin-recovery-code")?.addEventListener("keydown", (event) => { if (event.key === "Enter") verifyRecoveryCode(); });
  window.MONA_ADMIN_LOCK = lockPanel;
  window.addEventListener("pagehide", lockPanel);
})();
