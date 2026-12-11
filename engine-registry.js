"use strict";

/* Lightweight adapter registry. It creates safe extension points only;
 * no provider is activated and no credentials belong in this browser file.
 */
(() => {
  const definitions = {
    chat: { label: "Chat AI", state: "local-fallback", provider: "Mona Local Chat" },
    image: { label: "Image Generator", state: "not-configured", provider: null },
    audio: { label: "Audio / TTS", state: "device-native", provider: "Browser Speech Synthesis" },
    video: { label: "Video Generator", state: "local-preview", provider: "Device file preview" },
    storage: { label: "Conversation Storage", state: "browser-local", provider: "Browser localStorage" }
  };

  const adapters = Object.create(null);

  function known(name) {
    if (!Object.prototype.hasOwnProperty.call(definitions, name)) {
      throw new Error("Mona Engine: modul tidak dikenal.");
    }
  }

  const registry = {
    list() {
      return Object.keys(definitions).map(name => {
        const item = definitions[name];
        return Object.freeze({
          id: name,
          label: item.label,
          state: adapters[name] ? "ready" : item.state,
          provider: adapters[name] ? adapters[name].provider : item.provider,
          connected: Boolean(adapters[name])
        });
      });
    },

    get(name) {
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
      return this.get(name);
    },

    unregister(name) {
      known(name);
      delete adapters[name];
      return this.get(name);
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
