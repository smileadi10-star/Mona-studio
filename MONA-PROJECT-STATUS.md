# Mona AI Studio — Project Status

Last updated: 2026-12-11

## Current repository
- GitHub: https://github.com/smileadi10-star/Mona-studio
- Branch: main
- Public frontend: https://smileadi10-star.github.io/Mona-studio/

## Current milestone: activate the Mona AI Gateway

### Confirmed in the repository
- Cloudflare Worker source: `worker/index.js`.
- Wrangler configuration: `wrangler.toml`.
- Browser configuration: `config.js`.
- GitHub Actions deployment workflow: `.github/workflows/deploy-worker.yml`.
- Chat model configured in Worker: `@cf/zai-org/glm-4.7-flash`.
- Image model configured in Worker: `@cf/black-forest-labs/flux-1-schnell`.
- Worker uses the Cloudflare Workers AI binding; Gemini API is not used.
- Frontend endpoints in `config.js` are intentionally blank until a real Worker URL is confirmed.
- Provider keys must never be placed in frontend files or committed to GitHub.

### Latest deployment result
- Workflow: Deploy Mona AI Gateway.
- GitHub Actions run: https://github.com/smileadi10-star/Mona-studio/actions/runs/48730332635
- Latest known result: failed during publishing, after Wrangler uploaded the Worker bundle.
- Confirmed blocker in the deployment log: this Cloudflare account has not registered a `workers.dev` subdomain. The non-interactive GitHub Actions runner cannot accept the interactive registration prompt.
- This is not a confirmed API-token failure. The workflow recognized masked `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets during the retry.

### Next actions
1. Owner completes the one-time `workers.dev` subdomain registration in the Cloudflare dashboard. This registration step does not require enabling paid billing.
2. Re-run the GitHub Actions workflow “Deploy Mona AI Gateway”.
3. Inspect the successful deployment log and copy the exact Worker URL shown by Wrangler. Do not guess the subdomain or URL.
4. Test the exact Worker URL at `/health`.
5. Send a real test request to `/api/chat` and verify a model response.
6. Only after those checks pass, update `config.js` with the verified chat and image endpoint URLs and test the public frontend.

## Cost and provider constraints
- Keep the project on free options wherever possible.
- Do not use Gemini API.
- Do not enable paid billing, upgrade plans, or activate paid providers without explicit owner approval.
- Cloudflare Workers AI free allocation is limited; do not describe it as unlimited. Check the Cloudflare dashboard for the current allowance and model availability.
- Audio/TTS and Video are not active. Their routes are provider-neutral scaffolding and require a suitable approved provider and adapter. Do not claim they work.
- Offline mode means local app/device features and available local data; do not claim an offline AI model is installed unless one is actually added and tested.

## Working rules
- Continue from this status file rather than rebuilding completed work.
- Preserve the existing Mona interface and repository structure; make incremental changes.
- Never request or expose passwords, API tokens, or other secrets in chat.
- Be explicit about what is committed, deployed, and tested. A successful upload is not the same as a successful deployment.
