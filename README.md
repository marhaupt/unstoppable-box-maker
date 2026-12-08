# Unstoppable Box Maker

Generate printable STL card boxes for board game inserts of the Unstoppable system (Unstoppable,
Dungeon Crawler Carl: Unstoppable and other games or expansions on it).

**Open the app: https://unstoppable-box-maker.vercel.app**

You enter only slot depths in millimetres. The app builds the box in your browser, shows a live 3D
preview and downloads one STL per box. There is no server; the whole box lives in the URL hash, so a
link shares it.

![Unstoppable Box Maker: slot form, 3D preview and box size](docs/screenshot.png)

## How it works

The geometry is built in your browser with [manifold-3d](https://github.com/elalish/manifold) (WASM), so nothing is uploaded. The link holds the whole box, and the builder is validated against the reference models made in Fusion.

## Features

- Any number of slots, each with a depth and an optional name; add, remove, reorder
- Presets per game, advanced parameters (walls, cut-out, bottom window)
- Live 3D preview, STL download, light and dark mode

Full description: [docs/SPEC.md](docs/SPEC.md).

## Run locally

Source: <https://github.com/marhaupt/unstoppable-box-maker>

```sh
git clone https://github.com/marhaupt/unstoppable-box-maker.git
cd unstoppable-box-maker
pnpm install
pnpm dev
```

## Add a game or preset

1. Append one object to `GAMES` in `src/lib/presets/presets.ts` (see the comment at the top of the file). A preset may carry an optional `advanced` override (length, cut-outs, `autoCutouts`, which is true unless the preset says otherwise); Advanced's "changed" marks compare with these values.
2. Measure each stack of cards with a caliper, in mm with one decimal. Depths are the stack thickness, so
   measure the cards sleeved if you play sleeved.
3. Run `pnpm test:unit`; it validates every preset against the box schema.
4. Open a pull request. No code skills? Open a [preset request](../../issues/new?template=preset-request.yml)
   instead.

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
