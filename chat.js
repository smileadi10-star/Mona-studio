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
    try {
      // Generated image bytes stay in memory only; chat history remains lightweight.
      const saved = history.slice(-100).map(item => ({
        role: item.role,
        text: item.text,
        createdAt: item.createdAt
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (error) { console.warn("Mona Chat storage:", error); }
  }

  function add(role, text, media) {
    const item = { role, text, createdAt: new Date().toISOString() };
    if (media && typeof media.imageUrl === "string" && media.imageUrl.startsWith("data:image/")) {
      item.imageUrl = media.imageUrl;
    }
    history.push(item);
    history = history.slice(-100);
    persist();
    render();
    return item;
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
      paragraph.textContent = isOfflineMode() ? "Mode Offline aktif. Saya dapat membantu melalui panduan dan fungsi dasar secara lokal." : (navigator.onLine && endpoint ? "Mode Online aktif. Pesan Anda akan diproses melalui Mona AI Gateway." : "Gateway belum dapat digunakan. Fungsi lokal tetap tersedia.");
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
      if (item.imageUrl) {
        const image = document.createElement("img");
        image.className = "chat-generated-image";
        image.src = item.imageUrl;
        image.alt = "Gambar yang dibuat melalui Mona Image Studio";
        const download = document.createElement("a");
        download.className = "chat-image-download";
        download.href = item.imageUrl;
        download.download = "mona-chat-image.jpg";
        download.textContent = "Unduh gambar";
        bubble.append(image, download);
      }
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
      button.textContent = value ? "Mona sedang menyiapkan..." : "Kirim pesan ↑";
    }
    if (input) input.disabled = value;
    const clear = $("chat-clear");
    if (clear) clear.disabled = value;
    const modeToggle = $("mode-toggle");
    if (modeToggle) modeToggle.disabled = value;
  }

  function syncChatMode() {
    const note = $("chat-local-note");
    if (isOfflineMode()) {
      if (note) note.textContent = "Mode Offline: pesan diproses secara lokal dan tidak dikirim ke Mona AI Gateway.";
      status("Mode Offline aktif · Gateway tidak digunakan");
    } else if (!navigator.onLine) {
      if (note) note.textContent = "Koneksi internet tidak tersedia. Pesan akan diproses secara lokal.";
      status("Tidak ada internet · fungsi lokal tersedia", true);
    } else if (!endpoint) {
      if (note) note.textContent = "Gateway belum dikonfigurasi. Hanya fungsi lokal yang tersedia.";
      status("Gateway belum dikonfigurasi", true);
    } else {
      if (note) note.textContent = "Mode Online: pesan percakapan dikirim ke Mona AI Gateway untuk diproses.";
      status("Mode Online · Gateway dikonfigurasi; respons diverifikasi saat pesan dikirim");
    }
    if (!history.length) render();
  }

  function localReply(message) {
    const text = message.trim();
    const lower = text.toLocaleLowerCase("id-ID");
    const identity = window.MONA_CORE?.identity;
    const name = identity?.name || "Mona";

    if (/^(hai|halo|hello|hi|pagi|siang|sore|malam|assalamualaikum)[!. ]*$/i.test(lower)) {
      return "Halo, selamat datang. Saya " + name + ". Respons ini menggunakan fungsi lokal Mona. Ada hal yang ingin Anda kerjakan hari ini?";
    }

    if (/(siapa kamu|kamu siapa|identitas|profil mona)/i.test(lower)) {
      return "Saya " + name + ", " + (identity?.role || "asisten dan rekan kreatif") + ". Saya dirancang untuk bersikap ramah, cerdas, tenang, teliti, dan profesional. Saya mengikuti identitas Mona Core. Respons ini sedang diberikan melalui fungsi lokal sederhana, bukan model AI penuh.";
    }

    if (/(status|sudah terhubung|koneksi|online|offline|api|gateway)/i.test(lower)) {
      return "Status Mona saat ini:\n• Mode aktif: " + (isOfflineMode() ? "Offline (pemrosesan lokal)." : "Online (Gateway dapat digunakan).") + "\n• Riwayat percakapan: disimpan pada browser perangkat ini.\n• Mona AI Gateway: endpoint telah dikonfigurasi; status layanan diperiksa pada panel Pemeriksaan Sistem.\n• Generator gambar: satu uji generasi nyata melalui Cloudflare Workers AI telah berhasil; kuota tetap terbatas.\n• Audio AI dan Video AI: belum dikonfigurasi.\n• Suara bawaan perangkat: tersedia jika didukung browser.\n\nMode Offline tidak mengirim pesan ke gateway. Untuk memakai layanan AI yang telah tersedia, aktifkan Mode Online.";
    }

    if (/(buat|tulis|susun).*(cerita|sinopsis|naskah|dialog)/i.test(lower) || /(cerita|sinopsis|naskah|dialog)/i.test(lower)) {
      return "Baik, saya dapat membantu menyusun bahan cerita. Berikut kerangka yang dapat digunakan:\n\nJudul:\nGenre dan suasana:\nTokoh utama:\nTujuan tokoh:\nKonflik:\nAdegan pembuka:\nDialog penting:\nAkhir cerita:\n\nSilakan kirim ide awal Anda. Kita dapat merapikannya secara bertahap. Catatan: fungsi lokal ini menyediakan kerangka bantuan, belum menghasilkan penulisan bebas seperti model AI.";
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

    return "Pesan Anda telah tersimpan. Respons ini menggunakan fungsi lokal sederhana, bukan model AI penuh. Karena itu, kemampuan memahami pertanyaan umum dan menyusun jawaban bebas masih terbatas.\n\nSaya dapat membantu menyiapkan kerangka cerita, prompt gambar, rencana adegan video, dan naskah audio. Ketik “fitur” untuk melihat kemampuan yang tersedia.";
  }

  function isOfflineMode() {
    return window.MONA_APP_MODE?.get?.() === "offline";
  }

  async function askGateway(userMessage) {
    // Offline and disconnected states must never attempt a Gateway request.
    if (isOfflineMode() || !navigator.onLine || !endpoint) {
      add("assistant", localReply(userMessage));
      syncChatMode();
      return;
    }

    // Keep the latest messages while staying safely below the Worker 24 KB body limit.
    const recent = history.filter(x => x.role === "user" || x.role === "assistant").slice(-12);
    const encoder = new TextEncoder();
    const messages = [];
    let remainingBytes = 18000;
    for (let i = recent.length - 1; i >= 0; i--) {
      const item = { role: recent[i].role, text: recent[i].text };
      const size = encoder.encode(JSON.stringify(item)).length + 2;
      if (messages.length && size > remainingBytes) break;
      if (size > remainingBytes) continue;
      messages.unshift(item);
      remainingBytes -= size;
    }

    setBusy(true);
    status("Menghubungkan ke Mona AI Gateway...");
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
      status("Terhubung · " + (data.model || "Mona AI Gateway"));
    } catch (error) {
      console.error("Mona Gateway:", error);
      const detail = String(error?.message || "Kesalahan jaringan tidak diketahui.").slice(0, 240);
      add("system", "Koneksi AI gagal: " + detail + ". Pesan ini tidak dikirim ulang otomatis; Mona beralih ke jawaban lokal.");
      add("assistant", localReply(userMessage));
      status("Gateway bermasalah · respons lokal digunakan", true);
    } finally {
      setBusy(false);
      $("chat-input")?.focus();
    }
  }

  function isImageRequest(message) {
    if (/\b(?:buat|susun|tulis)\s+(?:kan\s+)?prompt\s+(?:untuk\s+)?gambar\b/i.test(message)) return false;
    return /\b(?:buatkan|buat|bikin|generate|gambarkan)\b/i.test(message) &&
      /\b(?:gambar|ilustrasi|image)\b/i.test(message);
  }

  async function generateImageFromChat(message) {
    const imageEndpoint = typeof window.MONA_CONFIG?.imageEndpoint === "string"
      ? window.MONA_CONFIG.imageEndpoint.trim()
      : "";
    if (!imageEndpoint || isOfflineMode() || !navigator.onLine) {
      add("assistant", localReply(message));
      syncChatMode();
      return;
    }
    if (message.length > 1800) {
      add("assistant", "Arahan gambar terlalu panjang. Ringkas menjadi maksimal 1.800 karakter, lalu kirim kembali.");
      return;
    }

    setBusy(true);
    status("Mengirim arahan ke Mona Image Engine...");
    try {
      const response = await fetch(imageEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: message.trim(), steps: 4 })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Mesin gambar menolak permintaan (" + response.status + ").");
      if (typeof result.dataUrl !== "string" || !result.dataUrl.startsWith("data:image/")) {
        throw new Error("Mesin gambar tidak mengembalikan gambar yang valid.");
      }
      add("assistant", "Gambar berhasil dibuat melalui " + (result.model || "Mona Image Engine") + ". Unduh gambar ini jika ingin menyimpannya; gambar tidak dimasukkan ke riwayat permanen.", { imageUrl: result.dataUrl });
      status("Gambar berhasil dibuat · Mona Image Engine");
    } catch (error) {
      const detail = String(error?.message || "Mesin gambar sedang tidak tersedia.").slice(0, 240);
      add("system", "Pembuatan gambar gagal: " + detail);
      status("Mesin gambar bermasalah", true);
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

    syncChatMode();
    window.addEventListener("mona:modechange", syncChatMode);
    window.addEventListener("online", syncChatMode);
    window.addEventListener("offline", syncChatMode);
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

      if (isImageRequest(message) && !isOfflineMode() && navigator.onLine) {
        await generateImageFromChat(message);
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
