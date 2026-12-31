# Roly Poly Portfolio

A Next.js portfolio template with a draggable, self-righting 3D figure on its homepage. It includes project pages, MDX notes with optional English and Chinese versions, a gallery, site search, and RSS.

![Homepage at 1440 × 900](docs/home.png)

## Quick start

Use Node.js 22 or newer and npm.

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. To verify and serve a production build:

```sh
npm run typecheck
npm run build
npm start
```

No environment variables are required. To enable analytics, set `NEXT_PUBLIC_ANALYTICS_SRC` and `NEXT_PUBLIC_ANALYTICS_ID` before building. See [`.env.example`](.env.example).

## Replace the samples

- [`src/site.config.ts`](src/site.config.ts) holds the name, role, site URL, email, social links, navigation, homepage copy, featured slugs, and gallery groups.
- [`src/app/blog/posts/`](src/app/blog/posts/) and [`src/app/work/projects/`](src/app/work/projects/) each contain two sample MDX files. The filenames are the page slugs. When renaming a featured project, update its slug in the site config as well. Use `<En>` and `<Cn>` for bilingual entries, as in `start-here.mdx`.
- Put images in [`public/images/`](public/images/) and update the MDX front matter or gallery config. Set the default share image in the site config. The favicon files are in `src/app/` and `public/icon.svg`.

## Change the figure

Edit `figureBlocks` in `src/site.config.ts` to change the three labels and their background and text colors. The figure's own colors are in [`bust.js`](src/components/home/figure/bust.js), and the floor and lights are in [`stage.js`](src/components/home/figure/stage.js).

On a phone, tap the still image to start the scene. With reduced motion, it stays still. To update the phone poster after a color or label change, open `/?debug` in Chrome at 390 CSS pixels wide, 2× device scale, with reduced motion and a mouse pointer. After the static figure loads, export the transparent PNG with `window.__figure.snapshot()` in the developer console. Crop the transparent space off the top, keeping the full width and bottom edge. Save it as `public/home/figure-poster-phone.webp` and update the dimensions in `src/components/home/poster.ts` if needed.

Open `/?tune` with motion enabled to try physics settings. The panel's **Copy JSON** button exports your settings; put the values you want to keep in [`params.js`](src/components/home/figure/params.js).

## Figure kit

![The 18 expressions on a cream background](docs/expressions.png)

[`assets/figure/expressions/`](assets/figure/expressions/) contains 1024 × 1024 transparent PNGs: 18 expressions in bust, head, and face crops, plus six full-body views. The face crop omits the torso. [`assets/figure/models/`](assets/figure/models/) contains three GLBs: the navy cap and lime bucket hat with the character's usual short glasses arms, plus a navy-cap variant with full-length arms. Use `--arms full` to render that option, or set `"arms":"full"` on a batch job.

The tools use a headless Chrome installation and the same procedural geometry as the homepage. Set `CHROME` to the browser executable if it isn't found automatically.

```sh
npm run figure:render -- --expression laugh --view head --output ./renders
npm run figure:render -- --expression smile --view full --turn 0.6 --background cream --size 1024 --output ./renders
npm run figure:export
```

Use the expression name from a PNG filename. `--view` accepts `bust`, `head`, `face`, or `full`; `--background` accepts `transparent` (the default), `orange`, `cream`, or a quoted `#rrggbb` color. Use `--hat cap`, `--hat bucket`, or `--hat none`, and give `--turn` in radians. For a batch, pass `--jobs path/to/jobs.json` with an array of objects such as `{"name":"laugh-head","expression":"laugh","view":"head","size":1024}`.

To export into a separate directory and render original and GLB round-trip previews, run `npm run figure:export -- --output ./model-check --preview`. The GLBs include geometry, materials, and embedded textures. The jacket and hat height textures are approximated with glTF normal maps. Studio lighting, per-material reflection strengths, and the homepage physics are supplied by the renderer or viewer rather than stored in the models.

## License and credits

The original template code, figure likeness, PNGs, and GLBs are [MIT licensed](LICENSE). The figure is modeled on Mingjian Shao. The navigation adapts Guglielmo Giannattasio's Nimbus UI Liquid Glass Navbar. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party terms.
