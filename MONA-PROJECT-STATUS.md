# Mona AI Studio — Project Status

Last updated: 2026-12-11

## Current repository
- GitHub: https://github.com/smileadi10-star/Mona-studio
- Branch: main
- Public frontend: https://smileadi10-star.github.io/Mona-studio/

## Current milestone: deploy and connect the Mona AI Gateway

### Confirmed in the repository
- Cloudflare Worker source: `worker/index.js`.
- Wrangler configuration: `wrangler.toml`.
- Browser configuration: `config.js`.
- GitHub Actions deployment workflow: `.github/workflows/deploy-worker.yml`.
- Frontend loads `app.js`, `config.js`, `chat.js`, `engine-registry.js`, and `core.js` from `index.html`.
- Chat model configured in Worker: `@cf/zai-org/glm-4.7-flash`.
- Image model configured in Worker: `@cf/black-forest-labs/flux-1-schnell`.
- Worker uses the Cloudflare Workers AI binding; Gemini API is not used.
- `config.js` now points Chat and Image Studio to the verified Worker URL/routes. Audio and Video endpoints remain blank.
- Provider keys and account tokens must never be placed in frontend files or committed to GitHub.

### Latest deployment result — SUCCESS
- Workflow: Deploy Mona AI Gateway.
- GitHub Actions run: https://github.com/smileadi10-star/Mona-studio/actions/runs/48758935139
- Latest attempt job: `149893531260`, conclusion: `success`.
- This deployment includes the chat response extraction update and `enable_thinking: false`. The update is deployed, but a successful real chat completion has not yet been confirmed.
- Wrangler deployed Worker `mona-ai-gateway` to:
  https://mona-ai-gateway.smileadi10.workers.dev
- Worker version ID: `65eb3642-a4b5-40ef-b44c-e7b14c4456c6`.
- Cloudflare dashboard confirms the existing `smileadi10.workers.dev` subdomain is registered and the Worker is active. No billing change or paid upgrade was made.

### Live health check
GET `/health` returned HTTP 200:
```json
{
  "ok": true,
  "service": "Mona AI Gateway",
  "chatConfigured": true,
  "creativeEngines": {
    "audio": false,
    "image": true,
    "video": false
  }
}
```
This confirms Worker availability and bindings/configuration only. It does not yet prove that an actual chat completion or image generation succeeds.

### Current frontend configuration
- `chatEndpoint`: `https://mona-ai-gateway.smileadi10.workers.dev`
- `imageEndpoint`: `https://mona-ai-gateway.smileadi10.workers.dev/api/generate/image`
- `audioEndpoint`: blank — no approved TTS provider configured.
- `videoEndpoint`: blank — no approved video provider configured.

### Next actions
1. Test a real chat completion after the latest Worker deployment; do not mark chat complete until a model reply is confirmed.
2. Generate one small test image and confirm a valid image result.
3. Review CodeQL findings and resolve any verified security issues.
4. Verify the successful source-backup run artifact can be downloaded and restored.
5. Test PWA installation, home-screen icon, update, and offline launch on Android.
6. Plan an independent off-GitHub backup copy; Git history and Actions artifacts are not a substitute for an independently stored backup.
7. Design database storage only after deciding which user data must persist and how privacy/deletion will work.
8. Keep Audio/TTS and Video disabled until a suitable provider and adapter are selected and approved.
9. Update this file after each verified milestone.

## PWA implementation milestone — committed, device testing pending

- `manifest.webmanifest` defines the installable standalone app, root-relative GitHub Pages scope, and PNG/SVG icon variants.
- Replaced `icon-192.png` and `icon-512.png` with matching Mona app icons; both PNG sizes are included in the app shell cache.
- `index.html` now includes the web app manifest, Apple home-screen metadata, and Apple touch icon.
- `app.js` registers the service worker with `updateViaCache: "none"` so stale HTTP caching is less likely to delay updates.
- `service-worker.js` cache is now `mona-ai-studio-v21`; it precaches the app shell and icons, removes older Mona caches on activation, and serves the cached app shell when navigation is offline.
- This is implementation committed to GitHub. Actual install prompt, icon appearance on Android, and airplane-mode launch still require a live-device test. PWA offline support covers cached app files, not online AI inference or uncached external resources.

## Supporting security and backup project
- Added `.github/workflows/security-check.yml`: scheduled and change-triggered CodeQL analysis for JavaScript/TypeScript. This is static code analysis, not a full antivirus or guarantee that the website is secure.
- Added `.github/workflows/backup-source.yml`: weekly source archive workflow plus manual dispatch, storing an Actions artifact for 30 days. It is committed but must be run and its artifact verified before backup is considered operational.
- GitHub repository history remains the primary version history. A separate off-GitHub backup copy and tested restore procedure are still pending.
- No database has been configured yet. Do not claim chat history or user data is backed up until persistent storage exists and its backup/restore process is tested.

## Cost and provider constraints
- Keep the project on free options wherever possible.
- Do not use Gemini API.
- Do not enable paid billing, upgrade plans, or activate paid providers without explicit owner approval.
- Cloudflare Workers AI free allocation is limited; do not describe it as unlimited. Check the Cloudflare dashboard for the current allowance and model availability.
- Audio/TTS and Video are not active. Their routes are provider-neutral scaffolding and require a suitable approved provider and adapter. Do not claim they work.
- Offline mode means local app/device features and available local data; do not claim an offline AI model is installed unless one is actually added and tested.

## Project history to preserve
- Initial web rescue and inspection used PSCK Auditor.
- PSCK Editor was used to rescue and repair the original `index.html`; although retired, it remains part of the project's origin story.
- The original motivation was to create an AI short drama/video project. Challenges in that creative workflow led to the idea of building Mona AI Studio.
- Future product ideas include an About Mona history section and a Creative Learning Center for backgrounds, sound/audio, visual characters, prompts, storyboards, and video templates.

## External tools and services
- PSCK Auditor — initial web inspection/rescue stage.
- PSCK Editor — early `index.html` rescue and editing.
- GitHub — source repository and version history.
- GitHub Actions — automated Worker deployment.
- Cloudflare Workers and Workers AI — secure backend gateway and AI inference.
- Wrangler — Worker deployment CLI used by the workflow.
- GitHub Actions Secrets — protected storage for Cloudflare token and account ID.
- TinyFish — browser automation assistance for Cloudflare dashboard tasks.
- GitHub Pages — public frontend hosting.

## Working rules
- Continue from this status file rather than rebuilding completed work.
- Preserve the existing Mona interface and repository structure; make incremental changes.
- Never request or expose passwords, API tokens, or other secrets in chat.
- Be explicit about what is committed, deployed, and tested. A successful upload is not the same as a successful deployment.
- Project documentation should capture milestones, decisions, configurations, tools, and verified results — not repetitive drag-and-drop or copy/paste troubleshooting.
