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
      title.textContent = "Selamat datang. Saya Mona.";
      const paragraph = document.createElement("p");
      paragraph.textContent = "Mode lokal siap. Saya dapat membantu melalui panduan dan fungsi dasar tanpa mengirim pesan ke layanan AI eksternal.";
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
      return "Halo, selamat datang. Saya " + name + ". Mode lokal sedang aktif. Percakapan disimpan pada perangkat ini dan tidak dikirim ke layanan AI eksternal. Ada hal yang ingin Anda kerjakan hari ini?";
    }

    if (/(siapa kamu|kamu siapa|identitas|profil mona)/i.test(lower)) {
      return "Saya " + name + ", " + (identity?.role || "asisten dan rekan kreatif") + ". Saya dirancang untuk bersikap ramah, cerdas, tenang, teliti, dan profesional. Saya mengikuti identitas Mona Core. Saat ini saya berjalan dalam mode lokal sederhana dan belum menggunakan model AI mandiri.";
    }

    if (/(status|sudah terhubung|koneksi|online|offline|api|gateway)/i.test(lower)) {
      return "Status Mona saat ini:\n• Mode aktif: " + (isOfflineMode() ? "Offline (pemrosesan lokal)." : "Online (Gateway dapat digunakan).") + "\n• Riwayat percakapan: disimpan pada browser perangkat ini.\n• Mona AI Gateway: endpoint telah dikonfigurasi; status layanan diperiksa pada panel Pemeriksaan Sistem.\n• Generator gambar: jalur Cloudflare Workers AI tersedia; hasil masih perlu diuji dari Studio.\n• Audio AI dan Video AI: belum dikonfigurasi.\n• Suara bawaan perangkat: tersedia jika didukung browser.\n\nMode Offline tidak mengirim pesan ke gateway. Untuk memakai layanan AI yang telah tersedia, aktifkan Mode Online.";
    }

    if (/(buat|tulis|susun).*(cerita|sinopsis|naskah|dialog)/i.test(lower) || /(cerita|sinopsis|naskah|dialog)/i.test(lower)) {
      return "Baik, saya dapat membantu menyusun bahan cerita. Berikut kerangka yang dapat digunakan:\n\nJudul:\nGenre dan suasana:\nTokoh utama:\nTujuan tokoh:\nKonflik:\nAdegan pembuka:\nDialog penting:\nAkhir cerita:\n\nSilakan kirim ide awal Anda. Kita dapat merapikannya secara bertahap. Catatan: mode lokal ini menyediakan kerangka bantuan, belum menghasilkan penulisan bebas seperti model AI.";
    }

    if (/(prompt|gambar|ilustrasi|visual)/i.test(lower)) {
      return "Untuk menyiapkan prompt gambar, gunakan susunan berikut:\n\nSubjek utama + ciri visual + aksi + lokasi + pencahayaan + suasana + gaya visual + komposisi + rasio gambar.\n\nJika menggunakan karakter Mona, pertahankan identitas visual resminya: rambut hitam panjang berkilau, mata cokelat besar, hiasan bunga biru-putih, dan kimono biru tua bermotif sakura biru-putih. Jalur generator gambar telah tersedia melalui Cloudflare Workers AI pada Mode Online. Mode Offline hanya menyiapkan prompt.";
    }

    if (/(video|adegan|scene|kamera|storyboard)/i.test(lower)) {
      return "Kita dapat menyiapkan rencana video dengan format berikut:\n\nAdegan 1 — lokasi dan waktu:\nAksi tokoh:\nDialog/narasi:\nGerakan kamera:\nSuasana dan pencahayaan:\nDurasi perkiraan:\nTransisi ke adegan berikutnya.\n\nStudio saat ini dapat menyimpan rencana produksi dan memutar file video lokal. Generator video AI belum terhubung.";
    }

    if (/(audio|suara|voice|bicara|tts)/i.test(lower)) {
      return "Audio Studio dapat menyimpan naskah, memutar file audio lokal, dan membacakan teks menggunakan mesin suara bawaan perangkat jika browser mendukungnya. Layanan Audio AI/TTS eksternal belum dikonfigurasi. Pengaktifan layanan tersebut menunggu pemilihan penyedia dan persetujuan biaya.";
    }

    if (/(bantu|fitur|bisa apa|cara pakai|mulai)/i.test(lower)) {
      return "Saya dapat membantu melalui fungsi Mona Studio yang tersedia:\n1. Menyusun kerangka cerita dan dialog.\n2. Menyiapkan struktur prompt gambar.\n3. Membuat kerangka adegan video.\n4. Menyiapkan naskah audio.\n5. Menjelaskan status fitur dan cara menggunakan Studio.\n\nSilakan sampaikan pekerjaan yang ingin Anda mulai. Untuk bantuan berbasis AI, aktifkan Mode Online.";
    }

    return "Pesan Anda telah tersimpan. Saat ini saya berjalan dalam mode lokal sederhana, bukan model AI penuh. Karena itu, kemampuan memahami pertanyaan umum dan menyusun jawaban bebas masih terbatas.\n\nSaya dapat membantu menyiapkan kerangka cerita, prompt gambar, rencana adegan video, dan naskah audio. Ketik “fitur” untuk melihat kemampuan yang tersedia. Pesan Anda tidak dikirim ke layanan AI eksternal.";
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
        add("assistant", "Mona OFF. Mode Offline telah diaktifkan. Pesan berikutnya diproses secara lokal dan tidak dikirim ke AI Gateway.");
        status("Mode lokal aktif · gateway diblokir");
        return;
      }
      if (/^mona\s+on$/i.test(message)) {
        window.MONA_APP_MODE?.set?.("online");
        add("assistant", endpoint
          ? "Mona ON. Mode Online telah diaktifkan. Pesan berikutnya dapat menggunakan AI Gateway."
          : "Mona ON. Mode Online telah dipilih, tetapi endpoint AI belum dikonfigurasi. Untuk sementara, saya tetap menggunakan jawaban lokal.");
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
