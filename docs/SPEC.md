# Unstoppable Box Maker — product spec

## Goal

- Web app that generates STL card boxes for board game inserts of the Unstoppable system (original
  Unstoppable, Dungeon Crawler Carl: Unstoppable, other games and expansions on that system).
- For players with another game or expansions who need different slots.
- No server: geometry and STL are made in the browser. Output is STL only (one box = one STL).
- Unofficial fan tool, not affiliated with the publishers; the footer says so. No game logos or art.

## Box shape

One parametric shape covers every box.

- Cuboid: width W, length L = 102 mm (long card side), height H = 71.8 mm (floor 1.6 + walls 70.2).
- N slots side by side along the width, each with its own depth d_i. Slot length = L − 2 × wall =
  98.8 mm, open at the top.
- Walls 1.6 mm between slots and at both ends: **W = Σ d_i + (N + 1) × wall**.
- Finger cut-out at the top goes through all walls over the full width (profile in the length × height
  plane):
  - U 38 mm deep from the top edge, centred on the length.
  - U side walls 63.28 mm apart (along length from 19.36 to 82.64).
  - U bottom corners chamfered 8 × 8 mm at 45°.
  - Top edge widened by an 8 × 8 mm chamfer, so the opening at the top runs from 11.36 to 90.64.
- Bottom cut-out (the "window" in code): from the bottom of the box up to 17.6 mm, same width 63.28 mm (19.36 to 82.64), top
  corners chamfered 8 × 8 mm. Cuts through all walls and the floor, so the box is open underneath.
- All dimensions (wall, length, height, finger and bottom cut-out sizes) are parameters, exposed in an
  "Advanced" section with the defaults above (another game may have other cards or box).
- Print orientation: floor on the bed, slots up. STL is Z-up, floor at Z = 0.
- The bottom cut-out roof (17.6 mm above the bed) needs supports; the user adds them in the slicer. The UI
  shows a short note.

### Profile in the length × height plane

Looking along the width axis (L horizontal, H vertical, defaults, not to scale):

```
 L = 0                                              L = 102
  |<-8->|                                    |<-8->|
  +-----+                                    +-----+   <- H = 71.8 (top edge)
   \    :                                    :    /
    \   :<------------ 63.28 --------------->:   /       top chamfer 8 x 8
     \  +------------------------------------+  /        (opening 11.36 .. 90.64)
      | |                                    | |
      | |             cut-out                | |         38 mm deep from the top
      | |                                    | |         (U walls at 19.36 / 82.64)
      | +\                                  /+ |
      |   \  chamfer 8 x 8                 /   |
      |    +------------------------------+    |   <- H - 38 = 33.8 (U bottom)
      |                                        |
      |            solid wall                  |
      |                                        |
      |     +------------------------------+   |   <- 17.6 (cut-out roof)
      |    /                                \  |
      |   /       bottom cut-out (open)       \ |   cut-out top corners chamfered 8 x 8
      |  |<-------------- 63.28 ------------->||
  ----+--+                                    +--+---- H = 0 (floor underside)
```

The bottom and finger cut-outs share the same width (63.28 mm) and centre; both cut through every wall over
the full box width. The bottom cut-out also cuts through the floor.

The bottom cut-out has an on/off switch (Advanced, default on). Off: the floor is closed, its
fields keep their values but are hidden and ignored (no geometry, no cross-field checks), and the
supports note is hidden. The finger cut-out has no switch (its 0 size still disables it).

### Automatic cut-outs

Advanced has an "Auto cut-outs" switch under Length / Height (default on). On, the cut-out fields are
computed from length L, height H and floor f and shown read-only (`readonly`, still focusable, no
resets); the schema resolves them first (`resolveAdvanced`), so preview, STL, URL and form agree. Off,
the fields are editable and start from the computed values; turning it on again discards edits. The
"changed" marks and resets compare cut-outs with the computed values, not the static ones. The bottom
cut-out switch works in both modes.

- Bottom cut-out height `wh = 16 + f` (17.6 for f = 1.6).
- Finger cut-out depth `d = min(38, H - wh - 16.2)` (16.2 mm of material between the two cut-outs).
- Chamfer `c` = the largest of 8, 6, 4, 2 with, for end offset `o = max(2.42 * c, c + 6)` (the `c + 6`
  keeps 6 mm of top-edge material at each end; it only applies to c = 4 and 2, so 8 and 6 give 19.36 and
  14.52) and `w = L - 2 * o`: `w - 2c >= 14`, `c <= d / 4`, `c <= wh / 2`. All four chamfers occur.
- Result: finger width = bottom width = `w`, all four chamfers = `c`, rounded to 0.01. L = 102, H = 71.8,
  f = 1.6 gives exactly the defaults (63.28, 38, 8, 17.6).
- No `c` fits (e.g. H = 40 or L = 30; with f = 1.6 the smallest box with cut-outs is H = 41.8, L = 34): every cut-out size is 0, which the schema and geometry treat as
  "no cut-out" (plain box, bottom cut-out too), and Advanced shows "Box too small for cut-outs."

## Input

- Only slot depths in mm (never card counts: sleeves, double-sleeving etc. make counts useless).
- Any number of slots: a row per slot; add, remove, reorder. Each slot has an optional name (helps
  orientation, part of the shared link).
- Box name (optional) is also part of the state.
- mm inputs with 1 decimal place.
- Presets grouped by game, depths in this order (names from the modelling session's README where known):
  - Dungeon Crawler Carl: Unstoppable
    - characters + starting: 5.5 ×6 (characters), 10.6 (build-your-own), 8.5, 8.5 (starting)
    - core + upgrades: core 1–6: 8.5, 10.5, 9.0, 8.5, 8.6, 6.3; upgrades 17.9; additional thread 8.1;
      stairs 2.4
    - floor 1: thread 1 10.0, boss 1 4.2
    - floor 2: thread 2 8.1, boss 2 7.4
    - floor 3: thread 3 10.0, quest 3 11.3
    - floor 4: thread 4 10.7, boss 4 3.5
  - Unstoppable (original) — no slot names known
    - characters + starting: 6.5 ×6, 8.5, 8.5
    - core + upgrades: 11.3, 12.6, 11.3, 11.3, 9.1, 9.3, 17.9
    - threats: 9.2, 9.2, 9.2
    - boss: 15.2, 9.5, 9.5
    - extra: 10.6
- Presets live in ONE data file so games and expansions are easy to add.
- Show the resulting width W live (and L × H). Only one box per state; no multi-box sums.
- Validation: positive depths, sane min/max (0.5–100 mm), max 30 slots, names ≤ 40 chars; warn (don't
  block) when W > 256 mm (common bed size).

## Units

Decision (from research): inputs stay in mm, inches are shown read-only (2 decimals) next to the size
only for checking the fit in a game box.

- Slicers and printers work in mm, and a 0.1 mm step would need 4 decimals in inches.
- Sources: https://www.fabbaloo.com/news/is-the-3d-printing-industry-metric-or-imperial ,
  https://forum.prusa3d.com/forum/prusaslicer/slicer-in-inches-instead-of-mm ,
  https://gridfinitygenerator.com/docs

## State in URL

- The whole box state (name, slots with names and depths, non-default advanced params) lives in the URL
  hash, compact and encoded: format version prefix + JSON → deflate (`CompressionStream`) → base64url.
- A link fully defines the box and can be shared.
- Invalid hash → fall back to the default box with a non-blocking notice.

### Format v1

`#v1.<payload>`, payload = base64url (no padding) of deflate-raw of compact JSON:

```json
{
	"n": "Box name",
	"p": "dcc-unstoppable/class-race",
	"s": [8.5, [5.5, "Slot name"]],
	"a": { "wall": 2 }
}
```

- `n` box name, omitted when empty.
- `p` id of the loaded preset (`<game id>/<preset id>`), omitted when none. It is the baseline of Advanced's
  "changed" marks, badge and resets: the preset's own advanced values (else the global defaults), with auto
  cut-outs computed for the current size. Untrusted: accepted only on an exact match with an existing preset
  id; anything else (unknown, wrong type, `__proto__`) means no preset, never an error. Loading another
  preset replaces it; editing slots or the name keeps it. Old links without `p` use the defaults.
- `s` slots in order: a bare number is the depth in mm (unnamed slot), `[depth, name]` a named one.
- `a` only the advanced fields that differ from the global defaults (not from the preset), by their field names; omitted when none.
  `window` is a boolean (`false` = no bottom cut-out); a link without it means it is on.
  `autoCutouts` is a boolean, written only as `false`; while it is on the cut-out fields are derived and
  not written. A link without `autoCutouts` that carries any cut-out field (older links) decodes as
  `autoCutouts: false` with those values kept; without either it is on.
- Decoder limits: hash ≤ 8192 chars, inflated JSON ≤ 16 KiB; then the shared valibot schema validates
  everything. Only known fields are read, so unknown or `__proto__` keys never reach the box.

## Security

The decoded hash is untrusted input.

- Validate with the SAME valibot schema as the form.
- Length limit on the raw hash; decompressed size cap (zip bomb).
- Numbers clamped or rejected; control characters stripped from names.
- Names are rendered only as text (never `{@html}`); the download filename is sanitised.

### Headers

- `vercel.json` sends `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a
  `Permissions-Policy` denying camera, microphone and geolocation.
- The strict CSP is `kit.csp` in `vite.config.ts` (hash mode; the pages are prerendered, so it is a
  `<meta>` tag): `default-src 'none'`, scripts `'self'` + `'wasm-unsafe-eval'` (manifold WASM) + hashes,
  styles `'self'` + hash (+ `style-src-attr 'unsafe-inline'` for style attributes), images `self data: blob:`,
  fonts and connections `'self'`, `object-src 'none'`, `base-uri 'none'`. No blob workers needed.
- `e2e/csp.test.ts` loads the build, renders the preview, downloads and asserts no CSP violations. When a
  dependency update changes an inline script or style it fails and prints the new hash.

## Output and UX

- Live 3D preview updating with parameters.
- STL download with a sensible filename (box name or preset, else `<N>-slots-<W>mm`).
- Light / dark mode (system default + toggle).
- Good UX and looks; headings in a tall narrow face (Barlow Condensed), body Inter; self-hosted fonts.
- All UI strings in one file (`messages/en.json`), ready for localisation; only EN now.
- mm vs inches: decided by research (see docs).

## Tech

- SvelteKit (Svelte 5) + adapter-static, prerendered shell, everything else client side. Vercel later.
- shadcn-svelte (Bits UI, Tailwind v4), sveltekit-superforms + formsnap (SPA mode) + valibot.
- manifold-3d (WASM, Apache-2.0) for geometry; three.js / Threlte for the preview; own binary STL writer.
- Paraglide JS for messages. pnpm. Vitest unit tests, Playwright e2e. ESLint + Prettier + svelte-check.
- License MIT. Public GitHub repo later.

## Verification

Reference STLs from Fusion live in `tests/fixtures/reference/DCC_*.stl` (Y-up: height is Y with the
floor at Y = −1.6, length 102 is Z, width is X 0..W). Rotate and shift before comparing.

| Reference           | Triangles | W (mm) | Volume (mm³) |
| ------------------- | --------- | ------ | ------------ |
| CHARACTERS+STARTING | 752       | 76.6   | 79275.2      |
| CORE+UPGRADES       | 752       | 95.8   | 84777.8      |
| FLOOR_1             | 220       | 19.0   | 22641.9      |
| FLOOR_2             | 220       | 20.3   | 23014.5      |
| FLOOR_3             | 220       | 26.1   | 24676.7      |
| FLOOR_4             | 220       | 19.0   | 22641.9      |

App output must match dimensions, volume and the shape of the finger and bottom cut-outs exactly (within float
tolerance).
