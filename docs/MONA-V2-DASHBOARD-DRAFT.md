# Mona AI Studio V2 — Dashboard Draft

Status: Draft implementation on isolated branch; not deployed to the live GitHub Pages site.

## Scope of this increment
- Refresh the Dashboard only, based on the approved Sakura Technology mockup.
- Keep the existing application shell, navigation destinations, page IDs, project storage, and JavaScript event hooks.
- Preserve the current V1 as the main branch until the owner reviews the preview and approves merging.

## Visual direction
- Bright sky blue, lavender, mint, ivory, and restrained sakura accents.
- Light, comfortable workspace surfaces with clear text contrast.
- Sidebar remains dark royal blue for strong navigation separation.
- Primary actions use saturated blue with white text; creative actions use lavender; secondary actions use outlined/high-contrast surfaces.
- Every clickable dashboard tile has an explicit button-like surface, border, hover/focus/pressed states, and readable labels.

## Dashboard content
- Welcome / hero panel with clear primary action.
- Six quick-access cards: Mona Chat, Image Studio, Video Studio, Audio Studio, Story Studio, Media Library.
- Recent project area retains the existing `recent-projects` element ID used by app.js.
- Existing navigation buttons and `data-go` values are preserved.
- Existing service capabilities are not overstated; Audio and Video remain described as not yet configured.

## Safety boundaries
- No changes to Worker, recovery/OTP, config.js, chat.js, admin.js, engine registry, storage keys, or service endpoints.
- No provider keys, tokens, or secrets are added.
- This branch must be reviewed on a preview before merge/deployment.
- After owner approval, merge/deploy this Dashboard increment only; inspect it before starting other rooms.
