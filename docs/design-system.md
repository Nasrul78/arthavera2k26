# Arthavera 2026 — Design System ("Medieval x Narnia")

Tagline: **Take the Throne, Make it Known!** · Arthavera 2K26 · Pentas Seni 2026 · 22 Des 2026 · SMKN 2 Buduran

## Mood

A royal tournament in a storybook kingdom: crimson banners, aged parchment, gilded crests,
torchlight. Narnian magic appears as _rare_ accents — frost (winter/White Witch) and
forest green (spring/Aslan's return).

## Palette (sampled from the Juknis PDF)

| Role           | Token                 | Hex               | Use                                   |
| -------------- | --------------------- | ----------------- | ------------------------------------- |
| Primary        | `crimson-600`         | #b01614           | CTAs, banners, active states          |
| Primary bright | `crimson-400/500`     | #d82827 / #cd1a19 | Hover, highlights                     |
| Deep           | `crimson-950`         | #300e13           | Dark-mode background, heavy text      |
| Surface        | `parchment-100/200`   | #f7ecd9 / #eed5b4 | Page & cards                          |
| Ink            | `parchment-950/900`   | #2a1912 / #4a2d23 | Body text                             |
| Accent         | `gold-500`            | #b48955           | Borders, crests, dividers             |
| Accent bright  | `gold-300`            | #dfb75a           | Glows, focus rings, accent on crimson |
| Secondary      | `ember-400/600`       | #b86138 / #95412f | Leather, tags, secondary info         |
| Magic          | `frost-*`, `forest-*` | —                 | ≤5% of any screen                     |

Ratio: **60% crimson / 25% parchment+brown / 10% gold / ≤5% magic accents.**

## Semantic tokens (single Royal Crimson theme)

There is **one theme only** — deep crimson background with parchment text and gold accents
(matches the Juknis PDF). No light/dark switch; do not add `dark:` variants or `data-theme`.
Use `bg-background text-foreground bg-surface border-border bg-primary text-primary-foreground
bg-accent text-muted-foreground ring-ring`. Parchment (`.card-scroll`, `bg-parchment`) is for
content cards that sit on top of the crimson page — use ink text (`parchment-950`) inside them.

## Class merging

Combine classes with `cn()` from `lib/utils.ts` (clsx + tailwind-merge), e.g.
`className={cn("btn-royal", isActive && "shadow-glow-gold", className)}`.

## Typography (app/fonts.ts)

| Token                  | Font              | Source                         | Use                                             |
| ---------------------- | ----------------- | ------------------------------ | ----------------------------------------------- |
| `font-display`         | EFCO Brookshire   | `app/fonts/` (licensed, local) | Logo "ARTHAVERA", hero h1 only                  |
| `font-script`          | New Romantics     | `app/fonts/` (local)           | Taglines, short flourishes                      |
| `font-heading`         | Cinzel Decorative | Google                         | h2-h3 section titles                            |
| `font-serif` (default) | Alegreya          | Google                         | **Main font** — body, paragraphs, lists (≥17px) |
| `font-label`           | Alegreya SC       | Google                         | Buttons, nav, labels, badges, h4-h6             |

Rules: decorative fonts (display/script) never for body copy or text under ~24px. Buttons use
Alegreya SC small caps — no forced `uppercase` needed.

## Icons (components/ui/icon.tsx)

- `<Icon name="crown" />` — always use the registry, never import icon packs directly in pages.
- All UI and medieval icons: **lucide-react**. Social brands: lightweight inline SVGs (do not install `react-icons`, its barrel files add 10+ MB in dev).
- Decorative icons are `aria-hidden`; pass `label` when the icon carries meaning.
- Color with tokens (`text-gold-400`, `icon-gilded`), sizes 16/20/24/32/48.
- Add new icons to the `icons` map first.

## Components (app/styles/components.css)

`.btn-royal` `.btn-gold` `.btn-ghost` `.card-scroll` `.card-shield` `.divider-ornate`
`.badge-seal` `.input-quill`
Utilities: `bg-parchment` `bg-banner` `bg-castle-night` `text-gilded` `text-engraved` `border-gilded`
Animations: `animate-flicker` `animate-unfurl` `animate-snowfall` (ease: `ease-royal`)

## Accessibility

- Page text: `parchment-100` on `crimson-950` (AAA). Inside parchment cards use `parchment-950`.
- Never put gold text on parchment for body copy (fails contrast) — gold is for ornaments/large display.
- Respect `motion-safe:` for flicker/snowfall.
