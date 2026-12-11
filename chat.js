"use strict";

/* Mona Chat shell, milestone 1.
 * Local-only conversation history; no AI model is called yet.
 * A secure backend can replace the local-notice handler later.
 */
(() => {
  const STORAGE_KEY = "mona-chat-history-v1";
  const $ = (id) => document.getElementById(id);

  function readHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item) =>
        item && typeof item.role === "string" &&
        typeof item.text === "string" &&
        (item.role === "user" || item.role === "system")
      ).slice(-100);
    } catch (error) {
      console.warn("Mona Chat: riwayat lokal tidak dapat dibaca.", error);
      return [];
    }
  }

  let history = readHistory();

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-100)));
      return true;
    } catch (error) {
      console.warn("Mona Chat: penyimpanan lokal gagal.", error);
      return false;
    }
  }

  function addMessage(role, text) {
    history.push({ role, text, createdAt: new Date().toISOString() });
    history = history.slice(-100);
    persist();
    render();
  }

  function render() {
    const container = $("chat-messages");
    if (!container) return;
    container.replaceChildren();

    if (!history.length) {
      const welcome = document.createElement("div");
      welcome.className = "chat-welcome";
      const avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.textContent = "M";
      const copy = document.createElement("div");
      const heading = document.createElement("b");
      heading.textContent = "Halo, aku Mona.";
      const paragraph = document.createElement("p");
      paragraph.textContent = "Ruang chat siap. Mesin AI akan dipasang setelah backend aman tersedia.";
      copy.append(heading, paragraph);
      welcome.append(avatar, copy);
      container.append(welcome);
      return;
    }

    history.forEach((item) => {
      const bubble = document.createElement("div");
      bubble.className = "chat-message " + item.role;
      const body = document.createElement("div");
      body.textContent = item.text;
      bubble.append(body);
      const time = document.createElement("time");
      const date = new Date(item.createdAt);
      time.textContent = Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
      bubble.append(time);
      container.append(bubble);
    });
    container.scrollTop = container.scrollHeight;
  }

  function init() {
    const form = $("chat-form");
    const input = $("chat-input");
    const clear = $("chat-clear");
    if (!form || !input || !clear) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const message = input.value.trim();
      if (!message) return;
      addMessage("user", message);
      addMessage("system", "Pesan ini tersimpan di perangkat. Mesin AI Mona belum terhubung, jadi belum ada jawaban AI yang dibuat. Setelah backend dan model dipasang, pesan dapat diteruskan ke Mona Core.");
      input.value = "";
      input.focus();
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });

    clear.addEventListener("click", () => {
      if (!history.length) return;
      history = [];
      persist();
      render();
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
