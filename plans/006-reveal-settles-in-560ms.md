# 006 — Scroll reveal settles in 560ms, not 1.35s

- **Status**: DONE (36d636c) — verified: reveal transitions compute 560ms ×3, delay step 45ms.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 2. Easing & duration
- **Estimated scope**: 1 file, 2 declarations (`src/styles/motion.css`)

## Problem

Cards reveal over `--dur-4` (1000ms) with a 70ms-per-index stagger delay. `--card-index` cycles 0–5 (`index % 6` in `ProjectCard.jsx:26`), so the last card in a row starts 350ms late and settles 1.35s after it enters the viewport — long after the reader has arrived.

```css
/* src/styles/motion.css:117-127 — current */
.reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition:
    opacity var(--dur-4) var(--ease-out),
    transform var(--dur-4) var(--ease-out),
    filter var(--dur-4) var(--ease-out);
  transition-delay: calc(var(--card-index, 0) * 70ms);
  will-change: transform, opacity;
}
```

## Target

```css
.reveal {
  transition:
    opacity 560ms var(--spring-ui),
    transform 560ms var(--spring-ui),
    filter 560ms var(--spring-ui);
  transition-delay: calc(var(--card-index, 0) * 45ms);
}
```

560ms + max 225ms delay = worst case settled at ~785ms, typical card ~600ms. Spring curve instead of `ease-out` matches how the rest of the card system moves (`--pin-scale` uses `420ms var(--spring-ui)`, `components.css:594`); the perceived settle is front-loaded, so cards read as "present" well before the tail ends.

## Repo conventions to follow

- Durations paired with `var(--spring-ui)` are written as literals in this codebase (`420ms var(--spring-ui)`), not via `--spring-ui-dur`. Follow that.
- The blur-in (`blur(6px)` → 0) is the reveal's signature and stays; 6px is well under the 20px transition-blur ceiling.

## Steps

1. `src/styles/motion.css:121-124`: replace the three `var(--dur-4) var(--ease-out)` durations with `560ms var(--spring-ui)`.
2. `src/styles/motion.css:125`: change `* 70ms` to `* 45ms` in the `transition-delay` calc.

## Boundaries

- Do NOT touch `.wr-word` (lines 138-149, hero word reveal — first-paint, rare; different budget) or any `--dur-*` token definitions in `tokens.css`.
- Do NOT change `--card-index` assignment in `ProjectCard.jsx` or the `useReveal` hook.
- Do NOT remove `will-change` (it is load-bearing for the blur composite; cleanup is a separate decision).

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: load Work, scroll slowly — each row is visibly settled ~600ms after entering; the last card in a 3-col row settles under 800ms. At 10% playback speed the rise is 24px with blur clearing in the front half of the spring.
- **Done when**: computed `transition-duration` on `.reveal` is 560ms for all three properties and `transition-delay` for `--card-index: 5` computes to 225ms.
