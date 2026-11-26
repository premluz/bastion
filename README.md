# Bastion

A high-fidelity, mobile-only prototype of a simulated wallet app: money,
investments, an explore feed, send/receive/trade flows, and an assistant.
Nothing is real. Every balance, price and transaction comes from a local,
deterministic ledger, and no funds or wallets are ever touched.

Interfaces are JSON scenes rendered through a component registry, an engine
inherited from Merlin. `CLAUDE.md` is the law for this repo; read it first.

## Quickstart

```
pnpm i
pnpm dev                                  # the app → localhost:5173
pnpm storybook                            # → localhost:6006
pnpm exec playwright install chromium     # one-time, for test:visual
```

## Packages (pnpm workspace)

| Package | What it is |
|---|---|
| `app/` | The app: Vite + React 19 + TypeScript strict, Astryx. Entry `app/src/main.tsx`. iOS wrapper (Capacitor) in `app/ios/`. |
| `mcp-server/` | MCP tools `list_scenes`, `get_scene`, `push_scene`, `query_data`, plus an SSE broadcast. `pnpm --filter mcp-server dev`. |
| `monolith/` | `@bastion/monolith`, the 3D cube used as the assistant orb, and its offline Blender pipeline. |
| `brand-studio/` | Internal tool for tuning the monolith. `pnpm --filter brand-studio dev`. |

## Commands

| Command | Does |
|---|---|
| `pnpm build` | Type-check and build the app to `app/dist` (what Vercel deploys). |
| `pnpm test` | Unit tests (vitest): contracts, bindings, resolver, ledger. |
| `pnpm lint:tokens` | No raw colour outside theme files, and every token present in every theme file. |
| `pnpm test:visual` | Playwright screenshot specs against Storybook (`tests/visual/`). |
| `pnpm verify` | `state:check` + `lint:tokens` + `test:visual`. |
| `pnpm state:check` / `state:archive` | Keep `STATE.md` under its cap by moving old entries to `STATE.archive.md`. |
| `pnpm ios:sync` / `ios:open` | Build, sync and open the iOS project. |

## Themes (`app/src/theme/`)

Three tiers, strictly cascading: primitives (`tokens.base.css`), semantic
tokens per theme file, then component tokens only where no semantic token
fits. Components read semantic tokens only, never Astryx variables or raw
colour. Every Astryx mapping is logged in `astryx-bridge.md`.

The theme is the `data-theme` attribute on the root; switching it is live and
remounts nothing. Settings offers Bastion, Aura, Liquid, Pastel and Cobalt,
each in dark and light. Adding a theme is one new mapping file; if a component
has to change for it, that is an architecture defect.

## Where things are written down

- **`CLAUDE.md`**: rules, closed dependency list, locked structure, session protocol.
- **`DECISIONS.md`**: decisions still in force, one line each. Read at session start.
- **`STATE.md`**: session log and open items, capped; older entries live in `STATE.archive.md`.
- **`tokens-spec.md`**, **`design-system.md`**, **`motion-language.md`**: the visual language.
