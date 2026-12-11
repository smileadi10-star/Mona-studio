# Mona AI Studio — modular architecture

## Historical starting point: Mona Chat shell

This section records the original prototype stage, when the chat page had local-only conversation history and did not yet send messages to an AI model. It is historical and superseded by the implementation update below.

## Current implementation update — 2026-12-11

- The static web PWA is hosted on GitHub Pages and connects Mona Chat to a Cloudflare Worker through the public `chatEndpoint` in `config.js`.
- The Worker handles `POST /api/chat` using the Cloudflare Workers AI binding and configured chat model. The owner has confirmed that Mona Chat now returns AI answers in the opened app.
- Chat history remains in browser localStorage; there is no server-side conversation database or cross-device synchronization.
- Image generation has a configured frontend route and Cloudflare Workers AI implementation. One real FLUX.1 Schnell generation was confirmed during the 2026-12-11 Beta smoke test; this does not guarantee unlimited quota.
- Audio/TTS and Video are not configured. Their provider-neutral routes are scaffolding only.
- The installed APK-specific build/configuration is not represented by native Android project files in this repository and must be checked separately if it is a distinct wrapper/build.
- PWA installation and offline launch still require testing on the owner's Android device.
- Online/Offline boundary: `chat.js` checks the shared app mode before sending a chat request. Exact `Mona OFF` / `Mona ON` commands switch modes locally. Mona Core health checks also skip network access in Offline mode. Live browser Network-panel verification and separate APK verification are still pending.
## Target architecture

- Web client (GitHub Pages): navigation, studio interfaces, chat interface, local drafts, and media preview.
- Mona Core / AI Gateway (future backend): authenticates requests, validates usage, routes requests to selected model providers, applies rate limits, and keeps provider secrets off the browser.
- Conversation service (future): user sessions and conversation history, with explicit privacy and retention controls.
- Creative engines (future): independently replaceable image, audio/TTS, and video providers. Start with one provider per capability; avoid unnecessary API calls and costs.
- Knowledge library (future): links to distributed document, media, and learning resources rather than forcing every asset into one server.
- Admin (future): account management, provider configuration, quotas, and service health.

## Security boundaries

1. Never place private API keys in app.js, chat.js, HTML, or any browser-delivered asset.
2. GitHub Pages cannot execute PHP or host a private server process. A separate backend host or serverless function is required for authenticated AI requests.
3. Provider selection and paid usage require owner approval. Default to free/open-source options where feasible.
4. Keep the user interface honest: a local-only message log is not an AI response.

## Upgrade path

1. Build and test the static UI.
2. Select a low-cost or free backend/runtime and one chat model.
3. Implement a server-side /api/chat endpoint with secret storage, rate limits, and error handling.
4. Connect the chat composer to that endpoint; preserve the existing interface.
5. Add image, TTS, and video adapters separately after quality and cost testing.


## Runtime diagnostics milestone

The Mona Core diagnostics panel performs local capability checks and, in Online mode only, a public Gateway health check:
- browser localStorage read/write availability;
- Service Worker support and registration state;
- browser speechSynthesis availability;
- native audio/video playback capability;
- Gateway health is read from `GET /health`; it reports configured Chat and Image availability plus unconfigured Audio/Video status. Offline mode skips this request.

The Gateway health check sends no conversation content or device data. Local capability checks do not send data to a server. A supported browser API does not guarantee that a particular device has a usable voice or media codec; the panel reports capability, not output quality.


## Canonical Mona identity profile

The canonical character identity is defined in `core.js` as the immutable `window.MONA_CORE.identity` object. It is the shared source of truth for future Chat, voice, and creative modules.

- Name and role: Mona, the AI assistant and creative partner of Mona AI Studio.
- Personality: friendly, intelligent, calm, attentive, and professional; humor is optional and context-dependent.
- Visual identity: anime woman with long glossy black hair, large brown eyes, blue-and-white floral hair ornaments, and a dark navy kimono with blue-and-white sakura patterns.
- Communication: polite, respectful, warm, professional Indonesian. Use “saya/Anda” by default; avoid slang and unsolicited jokes in initial greetings. Never hide limitations or claim unconnected capabilities.
- Online mode: internet-connected features and AI providers are usable only after a real secure gateway is configured.
- Offline mode: local device features and available local data; do not claim a local AI model until one is installed.
- Principles: tangible progress, safety, low cost, incremental upgrades, privacy, and transparency.

This profile defines the character and product behavior; it does not itself connect an AI model or generate responses.


## Mona Chat Gateway milestone

The chat client sends recent conversation context to a configurable backend endpoint only when window.MONA_CONFIG.chatEndpoint is set. Conversation history remains in browser localStorage; no server-side conversation database is added.

A Cloudflare Worker implementation lives at worker/index.js. It accepts POST /api/chat and GET /health, uses the canonical Mona persona as a system instruction, and calls Cloudflare Workers AI through the server-side AI binding. No external provider API key is required for this chat route. The default model is @cf/zai-org/glm-4.7-flash; it is a multilingual model optimized for dialogue and instruction following. The model can be changed through the CHAT_MODEL Worker variable without changing browser code. The Worker validates input, limits recent context and request size, and applies a best-effort per-isolate rate limit.

### Activation status

- Workers AI binding is configured in `wrangler.toml` and the Worker is deployed.
- `config.js` points Chat to the deployed Worker. The owner has confirmed a successful Chat response in the web app.
- Live `GET /health` currently reports `chatConfigured: true` and Image availability. This verifies service configuration, not successful image output.
- The latest known Worker deployment for the professional Mona communication prompt completed successfully in GitHub Actions run `48778651957`.

Workers AI currently includes a 10,000-Neuron daily free allocation. On the Workers Free plan, requests stop when the daily allowance is exhausted; exceeding it requires moving to a paid plan. Do not upgrade or enable paid billing without owner approval. Model availability and pricing can change, so verify the dashboard before activation. Voice/TTS is deliberately deferred.

## Beta stabilization milestone

- Added a persistent Chat shortcut in the top bar so Mona Chat is reachable without first opening the mobile drawer.
- Mobile navigation now exposes its expanded state to assistive technology, closes after choosing a page, and closes on outside tap or Escape.
- Studio pages can be opened directly with URL hashes such as `#chat`; the selected navigation item updates its current-page state.
- Service Worker cache advanced to `mona-ai-studio-v13`. Navigation requests now use network-first with a cached offline fallback, reducing the chance that an older cached HTML page hides a published update.
- This milestone improves navigation and update delivery; it does not connect an AI model or change the local-only privacy behavior.

## Modular engine registry milestone

- Added `engine-registry.js`, a small provider-neutral registry for Chat, Image, Audio/TTS, Video, and Storage adapters.
- The registry exposes `list`, `get`, `register`, `unregister`, and `run` methods. An adapter must explicitly provide a `run()` function before its slot can report as connected.
- No AI provider, account, API key, server, or paid service is activated by this milestone. Existing local Chat, browser voice, local media preview, and browser storage remain as they are.
- Mona Core diagnostics now reports the number of available adapter slots and how many external adapters are actually active.
- Service Worker cache advanced to `mona-ai-studio-v14` and precaches the registry module.


## Creative generation backend foundation

The Worker defines provider-neutral server routes for creative generation:
- `POST /api/generate/image`
- `POST /api/generate/audio`
- `POST /api/generate/video`

Each route accepts JSON with a required `prompt` string (1–4000 characters) and optional provider parameters. It forwards JSON to a server-configured HTTPS provider endpoint and returns the provider JSON response. The browser never supplies an upstream URL or provider secret.

Configure each capability independently in the Worker environment:
- `IMAGE_API_URL` plus secret `IMAGE_API_KEY`
- `AUDIO_API_URL` plus secret `AUDIO_API_KEY`
- `VIDEO_API_URL` plus secret `VIDEO_API_KEY`

This initial adapter contract assumes a provider accepting a Bearer token and JSON request/response. Providers with different authentication, multipart upload, binary media, or asynchronous job/polling protocols will need a dedicated adapter before activation. Do not configure arbitrary user-supplied URLs.

`GET /health` reports only whether each engine has its endpoint and secret configured; it does not claim that a provider is reachable or that generation succeeded. Requests are size-limited, prompt-validated, origin-checked, rate-limited best-effort per Worker isolate, and timed out. Provider calls may incur charges; do not add provider credentials or activate a paid provider without owner approval.

This generic adapter scaffolding now applies to Audio and Video only. Image generation has a separate Cloudflare Workers AI implementation and is connected to the public PWA through Image Studio. Audio/TTS and Video remain inactive until a suitable provider and its exact adapter are approved, configured, and tested.


## Image Engine milestone — FLUX.1 Schnell

The Image Studio now has a real backend integration path using the Cloudflare Workers AI binding:
- Route: `POST /api/generate/image`
- Model: `@cf/black-forest-labs/flux-1-schnell`
- Binding: `AI` in `wrangler.toml`; no image-provider API key is placed in the browser.
- Request: JSON `{ "prompt": "...", "steps": 4 }`; prompt is limited to 2,048 characters and steps are capped at four in the Beta default.
- Response: a JPEG data URL for preview and download in Image Studio.
- The browser only registers the Image Engine adapter when `imageEndpoint` is explicitly configured in `config.js`.
- The Worker health response reports whether the AI binding exists. This does not prove the provider is enabled, quota is available, or generation has succeeded.
- Cloudflare documents a 10,000-Neuron daily free allocation for Workers AI on Free plans. Usage above that allocation requires a Paid plan; this project does not enable billing or automatically upgrade. Stop generation when free quota is exhausted.

The Cloudflare Worker health endpoint currently reports Image availability and the frontend registers the Image adapter when `imageEndpoint` is configured. The published UI now reports the route as available in Online mode. A real generated image must still be created and checked before this engine is marked fully verified.


## Audio Engine milestone — provider-neutral TTS route

Audio Studio now has a generation workflow connected to the modular engine registry:
- Route: `POST /api/generate/audio` (the Worker validates and forwards requests through the server-side `AUDIO_API_URL` and `AUDIO_API_KEY` configuration).
- Browser endpoint: `audioEndpoint` in `config.js`, deliberately blank until a Worker route and approved TTS provider are ready.
- Request contract: JSON `{ "prompt": "...", "language": "id", "format": "mp3" }`; the gateway forwards the prompt and options to the configured HTTPS provider.
- Supported response contract: JSON containing base64 `audio` (MP3), `dataUrl`, or an HTTPS `audioUrl`/ `url`. The PWA displays an audio player and download link.
- The Audio adapter registers only when `audioEndpoint` is explicitly configured. The backend health status reports configuration only, not provider reachability or generation success.

No TTS provider is selected or activated in this milestone. Cloudflare's MeloTTS model is not selected because its current model page marks it deprecated (Nov 20, 2026), and community reports document unreliable non-English output. English-only Aura models are not a suitable default for Mona's Indonesian voice. Choose a provider only after checking Indonesian quality, terms, and free/paid quota; do not configure credentials or incur charges without owner approval. Browser Speech Synthesis and the manual Canva workflow remain available as fallbacks.


## Video Engine milestone — provider-neutral Beta UI

- Video Studio now has a dedicated Generate Video AI workflow using the existing secure Worker route `POST /api/generate/video`.
- The browser sends only the scene prompt and requested output preferences; provider URL and secret remain server-side as `VIDEO_API_URL` and `VIDEO_API_KEY`.
- The browser accepts a direct HTTPS video URL or a base64 MP4/WebM data URL from the provider and exposes playback and download.
- The generic Worker adapter currently supports synchronous JSON providers only. Providers that return asynchronous job IDs, require polling, or deliver binary/multipart responses need a dedicated server-side adapter before activation.
- `videoEndpoint` remains blank until a provider is explicitly approved and deployed. No provider, account, key, paid service, or generation is activated by this milestone.
- Service Worker cache advances to `mona-ai-studio-v17` because the application shell changed.


## Current professional communication and connection status

- Default Mona greetings and responses use polite Indonesian and the pronouns “saya/Anda”.
- Avoid slang, written laughter, excessive emoji, and unsolicited jokes at the start of a conversation. Humor is used only when invited or clearly welcomed by the user.
- Current verified health response: Chat configured = true; Image route available = true; Audio = false; Video = false.
- The actual image-generation output test, Audio/TTS provider selection, and Video provider selection remain open items.


## Beta readiness correction — 2026-12-11

- Audio AI/TTS and Video AI generation controls are disabled while their endpoints are blank. Local script saving, device speech synthesis, local audio/video playback, and scene planning remain available.
- The Chat engine registry now identifies Chat as Gateway-managed by `chat.js`, rather than incorrectly describing the Chat path as a local fallback. Chat continues to use its existing Gateway integration; no Chat/Core/Gateway flow was replaced.
- SDK & Tools now reports the successful single image-generation smoke test accurately. Audio/TTS and Video AI remain unavailable until an approved provider is configured.
