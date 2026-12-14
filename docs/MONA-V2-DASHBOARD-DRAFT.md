# Mona AI Studio V2 — Dashboard Draft (revised to original plan)

Status: Draft on isolated branch `design/mona-v2-dashboard`; not merged and not deployed to GitHub Pages V1.

## Source-of-truth visual direction
- Follow the original Sakura Technology direction: bright sky blue, lavender, mint, ivory, and restrained sakura-pink accents.
- Keep the interface fresh and bright rather than dim; avoid neon glare and preserve comfortable contrast for long editing sessions.
- Use the existing repository artwork `Studio AI Mona dengan Nuansa Sakura.png` in the Dashboard hero. Do not substitute a letter-M orb or hide the character on mobile.
- Retain the royal-blue navigation sidebar, with obvious active navigation and clear controls.
- Give each workspace its own light background identity: Chat blue/lavender, Image lavender/gallery, Video cinematic blue, Audio mint/lavender, Story sakura, Library ivory/blue. These are background identities only in this increment; detailed room redesign is deliberately staged after Dashboard approval.
- Primary actions are saturated blue with white text; secondary actions are white with strong blue outlines. Include hover, pressed, focus-visible, and disabled states where relevant.

## Dashboard content and behavior
- Hero with the real Mona artwork, welcome copy, and primary “Mulai proyek baru” action.
- Six quick-access cards: Mona Chat, Image Studio, Video Studio, Audio Studio, Story Studio, Media Library.
- Recent project area retains `id="recent-projects"`.
- Preserve existing page IDs and all navigation `data-go` values.
- Keep the existing truthful service status: Chat and Image use the gateway; Audio AI and Video AI remain unconfigured.

## Mobile requirements
- The Mona artwork remains visible on phone screens and moves below the welcome copy when needed.
- Quick-access cards use two columns on typical phone widths and one column on very narrow screens.
- Buttons remain high contrast with comfortable tap targets; no hero character element is hidden at mobile breakpoints.

## Safety and scope
- No changes to Worker, OTP/Recovery, `config.js`, `chat.js`, `admin.js`, engine registry, storage keys, or service endpoints.
- Existing artwork is reused; no provider keys, tokens, or secrets are added.
- V1 remains on `main`; review this isolated draft before any merge/deployment.
- Work on other rooms' detailed layouts only after the owner approves the Dashboard.
