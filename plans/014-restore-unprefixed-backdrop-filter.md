# 014 — Restore unprefixed backdrop-filter in production CSS

- **Status**: DONE (f34c9da) — step 2 declaration fix: removed authored `-webkit-` duplicates; LightningCSS then emits both forms (dist: 33 prefixed + 34 bare, 30 authored). Verified in Chrome: pin-card-inner `blur(18px) saturate(1.55)`, cp-panel `blur(28px)…`, reduced-transparency fallback engages. Plan 011 re-measured with real blur: no long tasks, trim not applied (addendum in 011).
- **Commit**: b22b3ba
- **Severity**: MEDIUM
- **Category**: Build pipeline (found via 5. Performance measurement in plan 011)
- **Estimated scope**: pipeline config and/or `-webkit-` duplicate declarations across `src/styles/*.css`; 1–3 files

## Problem

The Liquid Glass material depends on `backdrop-filter`, and the authored CSS declares it in pairs:

```css
/* src/styles/liquid.css:332-333 — authored (pattern repeats ~33× across stylesheets) */
backdrop-filter: blur(18px) saturate(155%);
-webkit-backdrop-filter: blur(18px) saturate(155%);
```

But the production bundle strips the unprefixed declaration and keeps only the prefixed one. Verified on the built CSS (`dist/assets/index-*.css`): `-webkit-backdrop-filter` ×33, bare `backdrop-filter` ×4 — and all 4 bare hits are Tailwind internals (`var(--tw-backdrop-blur…)`, `.backdrop-filter` utility), zero from authored rules.

Consequence, measured during plan 011: in current Chrome, `CSS.supports('-webkit-backdrop-filter', 'blur(18px)')` is `false` and computed `backdropFilter` on every `.pin-card-inner` is `none` — i.e. **no authored glass surface actually blurs its backdrop in production**. The site still looked glassy in screenshots because the material also uses layered translucent gradients, borders, and shadows; the transmission blur specifically has been absent. (Legacy `-webkit-` alias support was removed in modern Blink; Safari still needs the prefixed form until recently, which is why both were authored.)

Suspected cause: the Tailwind v4 / LightningCSS pipeline applies browser-target prefix logic that considers `-webkit-backdrop-filter` sufficient for its targets and drops the standard property. This plan fixes the pipeline/declarations — values stay exactly as authored.

## Target

- Built CSS contains bare `backdrop-filter` declarations for the authored rules (grep count of `(?<!-webkit-)backdrop-filter` excluding `--tw-` internals ≥ ~30).
- In Chrome, computed `backdropFilter` on `.pin-card-inner`, `.cp-panel`, `.nav-pill` is non-`none` (e.g. contains `blur(18px)`), and screenshots show real frosting over the light field.
- `prefers-reduced-transparency` fallbacks still win (they use `!important` — `liquid.css:925-926`).
- Safari coverage preserved: either both forms survive for targets that need the prefix, or unprefixed-only is shown safe for the supported browser set — record which in the plan's completion note.

## Repo conventions to follow

- Authored pattern is unprefixed-first, `-webkit-` second, adjacent lines (e.g. overridden nowhere; search `backdrop-filter` in `src/styles/`). Any solution must keep the reduced-transparency blocks (`liquid.css:913-939`, `motion.css:227ff`) functionally identical.
- Build: Vite (`dist/assets/index-*.css`). Confirm which minifier/transformer runs (`vite.config.*` + Tailwind v4 plugin) before changing config.

## Steps

1. Reproduce: build, then count in `dist/assets/index-*.css`: `-webkit-backdrop-filter` occurrences and bare `backdrop-filter` occurrences outside `--tw-` strings. Record both numbers.
2. First try the declaration fix: in `src/styles/*.css`, remove the `-webkit-backdrop-filter` duplicate lines (keep unprefixed only). Rebuild, recount. If bare declarations now survive (≥30 authored), proceed to step 4.
3. If LightningCSS still strips or mishandles them, adjust the pipeline instead: inspect how Tailwind v4/Vite invokes LightningCSS in this repo and set explicit targets that include unprefixed-`backdrop-filter` browsers (e.g. Chrome ≥ 76, Safari ≥ 18) so the standard property is emitted (prefixed added only where required). Rebuild and recount. Do not guess config keys — read the installed plugin's docs/types in `node_modules` first.
4. Verify in Chrome (CDP or DevTools): computed `backdropFilter` on `.pin-card-inner` and `.cp-panel` is non-`none`; `CSS.supports('backdrop-filter', 'blur(18px)')` true. Screenshot About + Work + palette open: frosting visibly stronger over the orbs than before.
5. Re-run plan 011's scroll measurement (same method, production build): real blur now applies on ~29 cards, so the perf picture may change. If jank now appears, apply 011's conditional trim (`blur(12px) saturate(120%)` on `.pin-card-inner` only) and re-measure. Record numbers in plan 011's Measurement section as an addendum.
6. Mobile pass: 390×844 screenshot of About/Work; confirm no regression and the ≤768px blur token (16px) still applies.

## Boundaries

- Do NOT change any blur radius/saturate *values* (011's verdict stands until step 5 re-measurement says otherwise).
- Do NOT touch reduced-transparency or `prefers-contrast` blocks.
- Do NOT disable CSS minification wholesale (`cssMinify: false`) as the fix — disproportionate bundle cost; fix targets/declarations instead.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes); dist grep counts recorded before/after.
- **Feel check**: screenshots (desktop + mobile) of About, Work, command palette, dossier open — backdrop frosting present and uniform; then `prefers-reduced-transparency: reduce` emulation → surfaces go solid exactly as before.
- **Done when**: authored bare `backdrop-filter` declarations exist in dist output, computed `backdropFilter` is non-`none` in Chrome, and plan 011 has a post-fix measurement addendum.
