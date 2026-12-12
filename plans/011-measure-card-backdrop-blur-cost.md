# 011 — Measure per-card backdrop blur cost; trim only if it drops frames

- **Status**: TODO
- **Commit**: 9c93707
- **Severity**: LOW
- **Category**: 5. Performance
- **Estimated scope**: measurement (no code) or 1 declaration in `src/styles/liquid.css:332`

## Problem

Every project card renders its inner surface with its own live `backdrop-filter`:

```css
/* src/styles/liquid.css:332-333 — current */
backdrop-filter: blur(18px) saturate(155%);
-webkit-backdrop-filter: blur(18px) saturate(155%);
```

On the Work tab that is ~29 simultaneous backdrop blurs painting over the animated light field (orbs, grain, weather canvas). The glass material is a settled design brief, so this plan does not remove it — it measures whether it visibly costs frames during scroll, and trims the two cheapest knobs only if it does. **Feel/performance here cannot be judged from code alone; the measurement is the deliverable.**

## Target

- If scroll is clean: **no code change**. Record the trace numbers in this plan's Status line as `DONE — no change, <evidence>`.
- If scroll shows backdrop-attributable jank: change line 332-333 to `blur(12px) saturate(120%)` (both prefixed declarations), re-trace, and keep the change only if the jank measurably improves and the cards still read as glass.

## Repo conventions to follow

- The shared token `--glass-blur: 22px` (`liquid.css:31`) governs nav/panels and is **not** in scope; the card rule hardcodes its own 18px/155% — that hardcode is the only thing this plan may touch.
- Mobile already drops the token to 16px (`@media (max-width: 768px)`, `liquid.css` line ~877) — precedent that blur radius is a perf dial in this codebase.

## Steps

1. Serve the production build (`npm run build`, then any static server on `dist/`). Open the Work tab in Chrome at 1440×900.
2. DevTools → Performance: record 10 seconds of continuous slow scrolling (top to bottom and back, steady pace — no scrollbar dragging). Note: long tasks (>50ms), dropped-frame count, and whether entries attribute to `backdrop-filter`/paint/composite.
3. Also record a 5-second idle on Work (no scroll) as baseline — backdrop blur costs mostly appear during damage/repaint, i.e. scroll and hover.
4. **If** dropped frames cluster during scroll: apply the 12px/120% trim to `liquid.css:332-333`, rebuild, re-record the same scroll. Compare dropped-frame counts.
5. Record both traces' numbers (dropped frames, worst long task) in this plan file under a `## Measurement` heading you add at the end, then set Status accordingly.

## Boundaries

- Do NOT touch `--glass-blur`/`--glass-saturate` tokens, `.pin-card` shell background, or any panel's blur.
- Do NOT remove backdrop-filter from cards entirely — the glass brief wins unless measurement is damning (worst long task >100ms attributable to paint on an ordinary scroll).
- Do NOT commit trace files or screenshots into the repo; numbers only, in this plan file.

## Verification

- **Mechanical**: if the trim was applied — `npm run lint` (0 warnings), `npm run build` (passes), and the Work tab still shows the light-field orbs refracted through cards in a screenshot.
- **Feel check**: after any trim, hover/scroll Work for 30s: cards still catch light on hover (specular `::after` unaffected), no visible banding where blur drops.
- **Done when**: this plan file contains recorded before numbers and a Status of either `DONE — no change` (with evidence) or `DONE — trimmed to 12px/120%` (with before/after numbers).
