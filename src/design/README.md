# Personal design tokens

The site's design language. Every page uses it.

- `tokens.css`: every token, one file, all prefixed `--mj-`. `global.css`: the page reset and skip link. The root layout imports both.
- `Button.tsx` + `Button.module.css`: the pill button (`ButtonLink`), built only from tokens.
- `Page.module.css`: the page shell. `PageBand.tsx`: the coloured band on index pages (Projects lime, Notes pink, Objects violet). `ArticleBand.tsx` + `Article.module.css`: the band and body of a note or case study.

## Writing notes and case studies

Plain Markdown gets the magazine layout from `src/mdx/editorial.ts` and `src/mdx/Prose.module.css`; posts need no extra markup.

| Write | Get |
|---|---|
| `## Heading` | a new section with the next colour (lime, orange, pink, violet), used by its lists, quotes, tables and highlight blocks |
| `> …` as the first block, or a short first paragraph | the large opening; the long paragraph after it gets a drop cap |
| `> **Label**: text` or `> [!TIP]` (any label, either language) | a highlight block in the section colour |
| `> short line` | a large pull quote when it is the only one in its section; longer quotes, runs of quotes, or ones with code or links stay near text size |
| `![alt](/images/x.webp "caption")` | a wide picture that opens full screen, with a caption |
| `<mark>`, `<kbd>` | marker highlight, key cap |
| `---` | three coloured dots; dropped right before a heading |

Reading time, the contents list and the progress bar are automatic.

## Rules

Plain React and CSS modules; read `--mj-*` and never hard-code a colour, size or radius.

| Group | Tokens | Use |
|---|---|---|
| Palette | `--mj-field` `-deep` `-glow`, `--mj-ink`, `--mj-cream`, `--mj-paper`, `--mj-lime`, `--mj-pink`, `--mj-violet` | raw colours; the 3D hero reads the same hexes |
| Roles | `--mj-bg`, `--mj-surface`, `--mj-text`, `--mj-text-weak`, `--mj-line`, `--mj-line-strong`, `--mj-focus` | what components use; text on `--mj-bg` and `--mj-surface` passes 4.5:1 |
| Type | `--mj-font-sans`, sizes `--mj-text-display / title / heading / lede / body / small`, weights, tracking, leading | system stack, no webfont |
| Spacing | `--mj-space-1…9` (4px base), `--mj-gutter`, `--mj-section`, `--mj-measure`, `--mj-content-width` | gaps, page padding, section rhythm |
| Radius | `--mj-radius-s / m / l / pill` | cards 22px (`l`), buttons pill |
| Buttons | `--mj-btn-height / -padding-x / -border / -font / -lift` (+ `-sm`) | 54px (48px under 760px), 2px ink border, lifts 2px with a hard shadow on hover |
| Motion | `--mj-ease`, `--mj-duration` | all hover and press transitions; disabled under `prefers-reduced-motion` |

Theme: light only (cream paper), whatever the visitor's system theme. Code blocks are ink. Dark mode is a later decision.
