"use strict";

/* Lightweight adapter registry. It creates safe extension points only;
 * no provider is activated and no credentials belong in this browser file.
 */
(() => {
  const definitions = {
    chat: { label: "Chat AI", state: "gateway-managed", provider: "Mona AI Gateway · chat.js" },
    image: { label: "Image Generator", state: "backend-pending", provider: "Cloudflare Workers AI · FLUX.1 Schnell" },
    audio: { label: "Audio / TTS", state: "backend-pending", provider: "Provider TTS menunggu persetujuan" },
    video: { label: "Video Generator", state: "backend-pending", provider: "Video provider menunggu konfigurasi" },
    storage: { label: "Conversation Storage", state: "browser-local", provider: "Browser localStorage" }
  };

  const adapters = Object.create(null);

  function known(name) {
    if (!Object.prototype.hasOwnProperty.call(definitions, name)) {
      throw new Error("Mona Engine: modul tidak dikenal.");
    }
  }

  function snapshot(name) {
    known(name);
    const item = definitions[name];
    const adapter = adapters[name];
    return Object.freeze({
      id: name,
      label: item.label,
      state: adapter ? "ready" : item.state,
      provider: adapter ? adapter.provider : item.provider,
      connected: Boolean(adapter)
    });
  }

  const registry = {
    list() {
      return Object.keys(definitions).map(snapshot);
    },

    get(name) {
      return snapshot(name);
    },

    register(name, adapter, provider) {
      known(name);
      if (!adapter || typeof adapter.run !== "function") {
        throw new Error("Adapter Mona wajib menyediakan fungsi run().");
      }
      adapters[name] = Object.freeze({
        run: adapter.run,
        provider: String(provider || "Adapter eksternal").slice(0, 80)
      });
      return snapshot(name);
    },

    unregister(name) {
      known(name);
      delete adapters[name];
      return snapshot(name);
    },

    async run(name, input, context) {
      known(name);
      const adapter = adapters[name];
      if (!adapter) throw new Error("Modul " + name + " belum diaktifkan.");
      return adapter.run(input, context);
    }
  };

  window.MONA_CORE = window.MONA_CORE || {};
  Object.defineProperty(window.MONA_CORE, "engines", {
    value: Object.freeze(registry),
    enumerable: true,
    configurable: false,
    writable: false
  });
})();
