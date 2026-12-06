# Unstoppable Box Maker — agent guide

Web app that generates STL card boxes for board game inserts of the Unstoppable system. Everything runs
in the browser; no server. Full product description: [docs/SPEC.md](docs/SPEC.md).

## Stack

SvelteKit (Svelte 5, TypeScript) + adapter-static, shadcn-svelte (Bits UI, Tailwind v4), superforms +
formsnap + valibot, manifold-3d (WASM), three.js / Threlte, Paraglide JS, pnpm, Vitest, Playwright,
ESLint + Prettier + svelte-check.

## Folder map

| Path                        | Content                                                       |
| --------------------------- | ------------------------------------------------------------- |
| `src/routes/`               | Pages and layout (single route, prerendered shell)            |
| `src/lib/box/`              | Shared types (`types.ts`), defaults and `boxWidth`            |
| `src/lib/geometry/`         | Pure geometry; `manifold.ts` loads the WASM module            |
| `src/lib/components/ui/`    | Generated shadcn-svelte components (excluded from ESLint)     |
| `messages/en.json`          | Every UI string (Paraglide; `src/lib/paraglide` is generated) |
| `e2e/`                      | Playwright tests                                              |
| `tests/fixtures/reference/` | Reference STLs from Fusion (see SPEC, "Verification")         |
| `docs/SPEC.md`              | Product spec                                                  |

Imports use the `#lib/...` alias (package.json `imports`), with explicit `index.js` for component
folders.

## Commands

```sh
pnpm dev          # dev server
pnpm build        # static build into build/
pnpm preview
pnpm check        # svelte-check
pnpm lint         # prettier --check + eslint
pnpm format
pnpm test:unit    # vitest
pnpm test:e2e     # playwright (first: pnpm exec playwright install chromium)
pnpm test         # both
```

## Conventions

- Svelte 5 runes only.
- shadcn-svelte components first; add new ones with `npx shadcn-svelte@latest add <name>`.
- Every UI string lives in `messages/en.json` and is used via `m.<key>()`. Preset data (game, preset and slot
  names in `src/lib/presets/presets.ts`) is content, not UI copy, and is exempt.
- Never use `{@html}` with user data; names are rendered as text only.
- Geometry is pure (no DOM, no Svelte) and unit-tested. The URL hash is untrusted: validate it with the
  same valibot schema as the form (see SPEC, "Security").

## Commits

- Short lowercase imperative subject, no body, no prefixes.
- No AI attribution: no `Co-Authored-By`, no "Generated with".
- One task = one commit; follow-up fixes to your own unpushed work are amended.

## Changes and releases

- Every change adds one short user-facing sentence to `CHANGELOG.md` under Unreleased (Functional /
  Fixed / Internal) in the same commit.
- Before 1.0.0: the `package.json` version is the single source of truth. Each push bumps it (the owner
  picks patch or minor), committed as `version X.Y.Z`. Entries stay under Unreleased; no tags.
- At each minor release add one message pair (`whatsnew_X_Y_N_title` / `_body`, a few words and one short
  line) per Functional entry to `messages/en.json` and a `src/lib/whatsnew/releases.ts` entry; the footer
  version opens that list.
- From 1.0.0: release with changelog heading `## X.Y — YYYY-MM-DD` and tag `vX.Y.Z`.
- Never push, tag or deploy without the owner's go-ahead.

## Definition of done

- `pnpm lint`, `pnpm check` and `pnpm test:unit` are green.
- New behaviour gets an e2e test, run on its own:
  `pnpm exec playwright test e2e/<file>.test.ts -g "<name>"`.
- Run the full e2e suite only at a release or when routing, layout or e2e infrastructure changes.
