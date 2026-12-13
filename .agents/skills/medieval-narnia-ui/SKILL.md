---
name: medieval-narnia-ui
description: Design rules for building any UI in the Arthavera 2026 project (Medieval x Narnia theme). Use whenever creating or editing pages, components, styles, or visual assets.
---

# Medieval x Narnia UI Skill

Before writing UI, read `docs/design-system.md`. Tokens live in `app/styles/theme.css`,
primitives in `app/styles/components.css`, JS colors in `lib/theme.ts`.

## Must
1. Use theme tokens only (`crimson-*`, `parchment-*`, `gold-*`, `ember-*`, `frost-*`, `forest-*`,
   or semantic `primary`, `surface`, `accent`…). **No** default Tailwind palette (`red-500`, `gray-*`, `slate-*`) and no raw hex in JSX.
2. Reuse primitives: `.btn-royal` (primary CTA), `.btn-gold` (special/award), `.btn-ghost`,
   `.card-scroll`, `.card-shield`, `.divider-ornate`, `.badge-seal`, `.input-quill`.
3. Typography (from `app/fonts.ts`): `font-display` (EFCO Brookshire) logo/hero only, `font-script` (New Romantics) taglines only, `font-heading` section titles, `font-serif` (Alegreya) for all body text, `font-label` (Alegreya SC) for buttons/nav/labels. Never use display/script fonts for body or small text. Never load fonts elsewhere.
3b. Icons: only via `<Icon name="…" />` from `components/ui/icon.tsx` (Lucide + inline social SVGs; never install `react-icons`). Add missing icons to the registry; no emoji icons.
4. Single Royal Crimson theme: crimson page, parchment text, gold accents. NO theme switch, no `dark:` variants, no `data-theme`. Ratio 60/25/10/5 (crimson / parchment-brown / gold / magic).
4b. Merge classes with `cn()` from `lib/utils.ts`; components accept and merge a `className` prop.
5. Sharp, chiselled radii (`rounded-sm`/`rounded-md`); use `rounded-arch` look for windows/frames. Avoid pill shapes except `.badge-seal`.
6. Accessible contrast: parchment text on crimson; ink (`parchment-950`) inside parchment cards. Gold text only ≥24px or decorative.
7. Wrap animations in `motion-safe:`. Mobile-first, keyboard focusable, visible `ring-ring`.
8. Copy voice: regal, adventurous, concise (e.g. "Enter the Arena", "Claim Your Crown"); Indonesian content OK.
9. Next.js here is v16 — check `node_modules/next/dist/docs/` before using APIs. Tailwind is v4 (CSS-first `@theme`, no tailwind.config).

## Avoid
- Glassmorphism, neon, flat corporate blue, emoji as icons, Comic/cartoon fonts.
- Overusing ornaments — one ornate element per section is enough.
- Frost/forest as primary colors.

## Adding tokens
Add to `@theme` in `app/styles/theme.css`, mirror in `lib/theme.ts`, document in `docs/design-system.md`.

## Reusable components (`@/components/ui`)
`Button` (royal/gold/ghost, loading), `Field` + `describedBy()` (label/hint/error wrapper), `TextInput` (icon/prefix/invalid),
`NumberStepper`, `Checkbox`, `SectionCard`, `Icon`, `LoadingScreen`. Reuse these before writing new markup; add new primitives to
`components/ui/` and export them from `index.ts`. Editable event/business values live in `config/`.
