# Unstoppable Inserts

Generate printable STL card boxes for board game inserts of the Unstoppable system (Unstoppable,
Dungeon Crawler Carl: Unstoppable and other games or expansions on it).

You enter only slot depths in millimetres. The app builds the box in your browser, shows a live 3D
preview and downloads one STL per box. There is no server; the whole box lives in the URL hash, so a
link shares it.

![Unstoppable Inserts: slot form, 3D preview and box size](docs/screenshot.png)

## How it works

The geometry is built in your browser with [manifold-3d](https://github.com/elalish/manifold) (WASM), so nothing is uploaded. The link holds the whole box, and the builder is validated against the reference models made in Fusion.

## Features

- Any number of slots, each with a depth and an optional name; add, remove, reorder
- Presets per game, advanced parameters (walls, cut-out, bottom window)
- Live 3D preview, STL download, light and dark mode

Full description: [docs/SPEC.md](docs/SPEC.md).

## Run locally

Source: <https://github.com/marhaupt/unstoppable-inserts>

```sh
git clone https://github.com/marhaupt/unstoppable-inserts.git
cd unstoppable-inserts
pnpm install
pnpm dev
```

## Tests

```sh
pnpm lint && pnpm check
pnpm test:unit
pnpm exec playwright install chromium   # once
pnpm test:e2e
```

## License

MIT, see [LICENSE](LICENSE).

## Disclaimer

Unofficial fan tool. Not affiliated with the publishers of Unstoppable or Dungeon Crawler Carl.
