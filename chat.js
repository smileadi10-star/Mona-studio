"use strict";
(() => {
  const STORAGE_KEY = "mona-chat-history-v2";
  const $ = id => document.getElementById(id);
  const endpoint = typeof window.MONA_CONFIG?.chatEndpoint === "string" ? window.MONA_CONFIG.chatEndpoint.trim() : "";
  let history = [];
  let busy = false;

  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(parsed)) history = parsed.filter(x => x && ["user","assistant","system"].includes(x.role) && typeof x.text === "string" && typeof x.createdAt === "string").slice(-100);
  } catch (error) { console.warn("Mona Chat history:", error); }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-100))); }
    catch (error) { console.warn("Mona Chat storage:", error); }
  }

  function add(role, text) {
    history.push({ role, text, createdAt: new Date().toISOString() });
    history = history.slice(-100);
    persist();
    render();
  }

  function render() {
    const box = $("chat-messages");
    if (!box) return;
    box.replaceChildren();

    if (!history.length) {
      const welcome = document.createElement("div");
      welcome.className = "chat-welcome";
      const avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.textContent = "M";
      const copy = document.createElement("div");
      const title = document.createElement("b");
      title.textContent = "Halo, aku Mona.";
      const paragraph = document.createElement("p");
      paragraph.textContent = "Mode lokal siap. Aku bisa membantu lewat panduan dan pola kerja sederhana tanpa mengirim pesan ke layanan luar.";
      copy.append(title, paragraph);
      welcome.append(avatar, copy);
      box.append(welcome);
      return;
    }

    history.forEach(item => {
      const bubble = document.createElement("div");
      bubble.className = "chat-message " + item.role;
      const body = document.createElement("div");
      body.textContent = item.text;
      bubble.append(body);
      const time = document.createElement("time");
      const date = new Date(item.createdAt);
      time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
      bubble.append(time);
      box.append(bubble);
    });
    box.scrollTop = box.scrollHeight;
  }

  function status(message, error = false) {
    const el = $("chat-engine-status");
    if (el) {
      el.textContent = message;
      el.classList.toggle("chat-status-error", error);
    }
  }

  function setBusy(value) {
    busy = value;
    const button = $("chat-form")?.querySelector('button[type="submit"]');
    const input = $("chat-input");
    if (button) {
      button.disabled = value;
      button.textContent = value ? "Mona menyiapkan..." : "Kirim pesan ↑";
    }
    if (input) input.disabled = value;
  }

  function localReply(message) {
    const text = message.trim();
    const lower = text.toLocaleLowerCase("id-ID");
    const identity = window.MONA_CORE?.identity;
    const name = identity?.name || "Mona";

    if (/^(hai|halo|hello|hi|pagi|siang|sore|malam|assalamualaikum)[!. ]*$/i.test(lower)) {
      return "Halo juga! 😊 Aku " + name + ". Mode lokal sedang aktif, jadi percakapan tetap tersimpan di perangkat dan tidak dikirim ke layanan AI luar. Mau kita kerjakan apa hari ini?";
    }

    if (/(siapa kamu|kamu siapa|identitas|profil mona)/i.test(lower)) {
      return "Aku " + name + ", " + (identity?.role || "asisten dan rekan kreatif") + ". Kepribadianku ramah, cerdas, tenang, teliti, dan sedikit humoris. Aku mengikuti identitas Mona Core. Saat ini aku berjalan dalam mode lokal sederhana, belum memakai model AI mandiri.";
    }

    if (/(status|sudah terhubung|koneksi|online|offline|api|gateway)/i.test(lower)) {
      return "Status Mona saat ini:\n• Chat lokal: aktif.\n• Riwayat percakapan: disimpan di browser perangkat ini.\n• API Key dan kartu pembayaran: tidak diperlukan untuk mode ini.\n• Model AI Online: belum dihubungkan.\n• Voice dan generator gambar/video: masih tahap pembaruan.\n\nJadi fungsi dasar bisa dipakai, tetapi kemampuan memahami pertanyaan bebas masih terbatas sampai model AI yang aman tersedia.";
    }

    if (/(buat|tulis|susun).*(cerita|sinopsis|naskah|dialog)/i.test(lower) || /(cerita|sinopsis|naskah|dialog)/i.test(lower)) {
      return "Siap, kita susun bahan ceritanya. Kerangka yang bisa dipakai:\n\nJudul:\nGenre dan suasana:\nTokoh utama:\nTujuan tokoh:\nKonflik:\nAdegan pembuka:\nDialog penting:\nAkhir cerita:\n\nKirim ide mentahmu, nanti kita rapikan bertahap. Catatan: mode lokal ini memberi kerangka bantuan, belum menghasilkan penulisan bebas seperti model AI.";
    }

    if (/(prompt|gambar|ilustrasi|visual)/i.test(lower)) {
      return "Untuk menyiapkan prompt gambar, gunakan susunan ini:\n\nSubjek utama + ciri visual + aksi + lokasi + pencahayaan + suasana + gaya visual + komposisi + rasio gambar.\n\nJika memakai Mona, pertahankan identitas visual resminya: rambut hitam panjang berkilau, mata cokelat besar, bunga biru-putih, dan kimono biru tua bermotif sakura biru-putih. Mesin pembuat gambar belum aktif di versi ini.";
    }

    if (/(video|adegan|scene|kamera|storyboard)/i.test(lower)) {
      return "Kita bisa menyiapkan rencana video dengan format:\n\nAdegan 1 — lokasi dan waktu:\nAksi tokoh:\nDialog/narasi:\nGerakan kamera:\nSuasana dan pencahayaan:\nDurasi perkiraan:\nTransisi ke adegan berikutnya.\n\nStudio saat ini membantu menyimpan rencana; renderer video AI belum terhubung.";
    }

    if (/(audio|suara|voice|bicara|tts)/i.test(lower)) {
      return "Audio Studio sudah bisa menyimpan naskah, memutar file audio lokal, dan memakai suara bawaan perangkat jika browser mendukungnya. Suara neural yang lebih alami belum diaktifkan. Kita jadikan itu pembaruan setelah fondasi utama stabil.";
    }

    if (/(bantu|fitur|bisa apa|cara pakai|mulai)/i.test(lower)) {
      return "Aku bisa membantu melalui fungsi dasar Mona Studio:\n1. Menyusun kerangka cerita dan dialog.\n2. Menyiapkan struktur prompt gambar.\n3. Membuat kerangka adegan video.\n4. Menyiapkan naskah audio.\n5. Menjelaskan status fitur dan cara memakai Studio.\n\nKetik topik yang ingin dikerjakan. Untuk jawaban bebas dan penalaran lebih luas, kita perlu menambahkan model AI nanti.";
    }

    return "Pesanmu sudah tersimpan. 😊 Saat ini aku berjalan dalam mode lokal sederhana, bukan model AI penuh, jadi belum bisa memahami semua pertanyaan atau membuat jawaban bebas.\n\nCoba minta bantuan untuk kerangka cerita, prompt gambar, rencana adegan video, naskah audio, atau ketik “fitur” untuk melihat kemampuan yang tersedia. Pesanmu tidak dikirim ke layanan luar.";
  }

  function isOfflineMode() {
    return window.MONA_APP_MODE?.get?.() === "offline";
  }

  async function askGateway(userMessage) {
    // Offline is a hard network boundary: do not call fetch or the AI gateway.
    if (isOfflineMode() || !endpoint) {
      add("assistant", localReply(userMessage));
      status("Mode lokal aktif · tanpa pengiriman ke AI Gateway");
      return;
    }

    const messages = history.filter(x => x.role === "user" || x.role === "assistant")
      .slice(-12).map(x => ({ role: x.role, text: x.text }));
    setBusy(true);
    status("Menghubungkan ke Mona Core...");
    try {
      const response = await fetch(endpoint.replace(/\/$/, "") + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gateway menolak permintaan (" + response.status + ").");
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Gateway mengirim jawaban kosong.");
      add("assistant", data.reply.trim());
      status("Terhubung · " + (data.model || "Mona Core"));
    } catch (error) {
      console.error("Mona Gateway:", error);
      const detail = String(error?.message || "Kesalahan jaringan tidak diketahui.").slice(0, 240);
      add("system", "Koneksi AI gagal: " + detail + ". Pesan ini tidak dikirim ulang otomatis; Mona beralih ke jawaban lokal.");
      add("assistant", localReply(userMessage));
      status("Mode lokal · " + detail, true);
    } finally {
      setBusy(false);
      $("chat-input")?.focus();
    }
  }

  function init() {
    const form = $("chat-form");
    const input = $("chat-input");
    const clear = $("chat-clear");
    if (!form || !input || !clear) return;

    status(isOfflineMode()
      ? "Mode lokal aktif · gateway diblokir"
      : endpoint ? "Gateway dikonfigurasi · siap diuji" : "Mode lokal aktif · tanpa API");
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const message = input.value.trim();
      if (!message || busy) return;
      add("user", message);
      input.value = "";

      // Exact natural-language commands switch modes locally, without a gateway request.
      if (/^mona\s+off$/i.test(message)) {
        window.MONA_APP_MODE?.set?.("offline");
        add("assistant", "Mona OFF. Mode Offline aktif. Pesan berikutnya diproses secara lokal dan tidak dikirim ke AI Gateway.");
        status("Mode lokal aktif · gateway diblokir");
        return;
      }
      if (/^mona\s+on$/i.test(message)) {
        window.MONA_APP_MODE?.set?.("online");
        add("assistant", endpoint
          ? "Mona ON. Mode Online aktif. Pesan berikutnya dapat menggunakan AI Gateway."
          : "Mona ON. Mode Online dipilih, tetapi endpoint AI belum dikonfigurasi. Aku tetap memakai jawaban lokal.");
        status(endpoint ? "Mode Online · gateway tersedia" : "Mode Online · endpoint belum tersedia");
        return;
      }

      await askGateway(message);
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    clear.addEventListener("click", () => {
      if (busy) return;
      history = [];
      persist();
      render();
    });
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
