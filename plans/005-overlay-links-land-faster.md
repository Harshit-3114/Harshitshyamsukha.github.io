# 005 — Mobile menu links land in under 650ms and aren't clickable while invisible

- **Status**: DONE (36d636c + amendment b53c97e) — review found Blink ignores delay on discrete pointer-events transitions (minimal repro confirmed), so 'live' gating moved to JS timers in Nav.jsx (link i at i*35+380ms, foot 640ms). Verified in Chrome: pe none at ~180ms → auto by ~980ms.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 2. Easing & duration; 4. Interruptibility
- **Estimated scope**: 1 file (`src/styles/nav.css`), 3 rules

## Problem

The mobile nav overlay staggers 11 links with 700ms durations and a 60ms-per-index delay (`Work`…`Void` is `--i` 0–10), so the last link finishes ~1.3s after the menu opens. Worse, the links are fully clickable while still at `opacity: 0` — the stagger is pure `transition-delay`, and hit-testing doesn't wait for paint.

```css
/* src/styles/nav.css:272-297 — current */
.overlay-link {
  /* … */
  opacity: 0;
  transform: translateY(48px);
  clip-path: inset(0 0 100% 0);
  transition:
    opacity var(--dur-3) var(--ease-out),
    transform var(--spring-ui-dur) var(--spring-ui),
    clip-path var(--dur-3) var(--ease-out),
    color var(--dur-1) var(--ease-out);
  transition-delay: calc(var(--i, 0) * 60ms);
}
.overlay-link.in {
  opacity: 1;
  transform: translateY(0);
  clip-path: inset(0 0 -20% 0);
}
/* on exit the links leave the way they came in */
.nav-overlay.is-closing .overlay-link {
  opacity: 0;
  transform: translateY(26px);
  clip-path: inset(0 0 100% 0);
  transition:
    opacity var(--dur-2) var(--ease-soft),
    transform var(--dur-2) var(--ease-soft),
    clip-path var(--dur-2) var(--ease-soft);
  transition-delay: calc(var(--i, 0) * 22ms);
}
```

```css
/* src/styles/nav.css:322-325 — current */
transition-delay: 520ms;   /* .overlay-foot, on top of --dur-3 700ms durations */
```

## Target

```css
.overlay-link {
  pointer-events: none;
  transition:
    opacity 380ms var(--ease-out),
    transform 380ms var(--ease-out),
    clip-path 380ms var(--ease-out),
    color var(--dur-1) var(--ease-out),
    pointer-events 0s linear calc(var(--i, 0) * 35ms + 380ms);
  transition-delay:
    calc(var(--i, 0) * 35ms),
    calc(var(--i, 0) * 35ms),
    calc(var(--i, 0) * 35ms),
    0ms,
    0ms;
}
.overlay-link.in {
  pointer-events: auto;
  /* existing opacity/transform/clip-path values unchanged */
}
.nav-overlay.is-closing .overlay-link {
  pointer-events: none;
  transition:
    opacity 240ms var(--ease-out),
    transform 240ms var(--ease-out),
    clip-path 240ms var(--ease-out);
  transition-delay: calc((10 - var(--i, 0)) * 16ms);
  /* existing opacity/transform/clip-path values unchanged */
}
```

`.overlay-foot`: `transition-delay: 520ms` → `260ms`; durations `var(--dur-3)` → `380ms`.

Worst-case landing time: 10 × 35ms + 380ms = **730ms**, down from ~1.3s. `pointer-events` flips on a delayed 0s transition keyed to the same stagger + duration, so a link becomes clickable exactly when it finishes arriving — never before (discrete property, no interpolation cost). Exit reverses the stagger (last link leaves first) instead of replaying the entrance order. Note `calc((10 - var(--i)) * 16ms)`: if `--i` ever exceeds 10 the delay goes negative, which CSS treats as "already in progress" — safe.

Specificity check: `.nav-overlay.is-closing .overlay-link` (0,3,0) beats `.overlay-link.in` (0,2,0), so closing wins `pointer-events: none` even though `.in` is still on the element.

## Repo conventions to follow

- Masked-rise stagger is this file's own pattern (`clip-path: inset(0 0 100% 0)` → `inset(0 0 -20% 0)`); keep the mask, only retime it.
- `--i` is set inline per link in the nav component — do not touch the markup.

## Steps

1. `src/styles/nav.css:275-280`: replace the `.overlay-link` `transition` + `transition-delay` declarations with the target block. Add `pointer-events: none;` to the rule.
2. `src/styles/nav.css:282-286`: add `pointer-events: auto;` to `.overlay-link.in`.
3. `src/styles/nav.css:288-297`: replace the exit `transition`/`transition-delay` with the target values; add `pointer-events: none;`.
4. `src/styles/nav.css:320-325` (`.overlay-foot`): durations `var(--dur-3)` → `380ms` (both opacity and transform lines); `transition-delay: 520ms` → `260ms`.

## Boundaries

- Do NOT touch the `.nav-overlay` container animation (`nav.css:236`, `overlayIn` spring-sheet 512ms) or the burger morph.
- Do NOT change `--i` assignment, link markup, or the `.overlay-inner` layout.
- Plan 009 also touches `nav.css:241` (`.nav-overlay.is-closing` easing) — no overlap with these lines; order between the two plans doesn't matter except both must land eventually.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: at 390×844, open the burger menu: all links fully visible by ~800ms (screenshots at 300ms / 800ms). At ~150ms after opening, `document.elementFromPoint()` over the (invisible) second link must NOT return the link. Close the menu: links leave in reverse order, last-in first-out, done by ~400ms. Repeat open/close rapidly — no link stuck visible after close.
- **Done when**: computed `transition-duration` on `.overlay-link` is 380ms (opacity) and `pointer-events` computes to `none` before `.in` + delay elapses.
