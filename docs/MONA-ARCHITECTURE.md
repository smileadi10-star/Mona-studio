# Mona AI Studio — modular architecture

## Current milestone: Mona Chat shell

This repository is a static PWA hosted on GitHub Pages. The chat page added in this milestone is an interface prototype with local-only conversation history. It does not send messages to an AI model and must not be presented as a functioning AI assistant yet.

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

The Mona Core diagnostics panel performs local capability checks only:
- browser localStorage read/write availability;
- Service Worker support and registration state;
- browser speechSynthesis availability;
- native audio/video playback capability;
- AI Gateway remains explicitly marked as not connected until a real backend endpoint is configured.

These checks do not send user content or device data to a server. A supported browser API does not guarantee that a particular device has a usable voice or media codec; the panel reports capability, not output quality.
