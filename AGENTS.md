<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Oxlint
skips the files Lovable Cloud and Lovable Auth generate under
`src/integrations/`. Both tools skip the Lovable Emails files
(`src/routes/lovable/email/`, `src/routes/email/unsubscribe.ts`,
`src/lib/email-templates/`), companion apps (`expo/`, `mobile/`, `desktop/`),
`.lovable/` and agent tooling folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. When Lovable reports a `lint`
build error, that is this script failing after your last edit. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.

## Game architecture

- Public site text reads use a publishable-key server function and narrow read-only RLS, so page text persists in Cloud without granting visitor writes.

- Adapt render quality with sustained frame-time windows and a cooldown; skip loading, paused and hidden-tab samples so graphics do not oscillate or mistake inactivity for device limits.

- Keep the full small-sided football match in a deterministic simulation separate from the penalty practice rules; render both teams on the city field without affecting campaign completion.
- Emit vehicle analytics directly in successful simulation actions; latch braking per press so keyboard and touch share counts without per-frame duplicates.
- Keep game rules and level data in `src/game/sim/`, rendered by `src/game/scene/` and controlled through `src/game/ui/`; this lets rules be tested without WebGL.
- Mount the home game with `ssr: false`, and use a single scene stepper for input, simulation and camera; browser-only rendering and deterministic frame ordering prevent hydration and update bugs.
- Store per-frame state in `BunkGame`, not React state; the HUD refreshes independently and the Canvas only remounts on level changes.
- Render one bounded neighborhood directly in campaign coordinates; keep home colliders and render placements shared, so streets and mission barriers agree with what the player sees.
- The game is built on three.js with the `3d-game` skill. Before any change to the game, its rendering or performance, read that skill when available; rendering pitfalls are easy to miss.
- Normalize and clone each CDN-hosted GLB in the shared model helper; cached assets must not be mutated or share a scene instance.
- Use a perspective third-person chase camera whose heading lives in `BunkGame.cameraYaw` and feeds `cameraMovement`; movement then always matches what the player sees, including after a drag-to-turn.
- Use `?level=1..5` and dev-only `window.__game` methods `snapshot`, `sim`, `goToLevel`, `teleport`, `interact`, `timing`, and `capture` for verification; set `data-scene-ready` after loaded assets have drawn.
- Offline story progress uses validated versioned local storage; online play and cross-device progress must use Cloud rather than pretend local data is shared.
