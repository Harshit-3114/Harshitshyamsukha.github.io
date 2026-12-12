# 004 — Reduced motion drops movement, keeps comprehension fades

- **Status**: DONE (134a69e) — verified in Chrome: palette transition-property is opacity-only at 160ms under reduced-motion emulation; reveals visible.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 6. Accessibility
- **Estimated scope**: 1 file, ~20 lines changed in one block
- **Depends on**: 001 (both edit the reduced-motion block in `motion.css`; do 001 first or merge the `.pin-wrap` line — see step 3)

## Problem

The reduced-motion block nukes *every* duration to 0.01ms — including the opacity cross-fades that its own comment says must stay. Surfaces that need a state change to be legible (palette, dossier, tab content, console) snap instead of fading, and the FLIP modal lands with no fade at all.

```css
/* src/styles/motion.css:180-196 — current */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
  /* … .reveal / .overlay-link / .pin-card visibility rules follow … */
}
```

The comment at lines 181-185 states the intent — "Slides and springs become short opacity cross-fades; colour and opacity changes that aid comprehension stay" — the code does not deliver it.

## Target

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
  }
  /* movement off; comprehension fades stay — short and opacity-only */
  .cp-overlay,
  .cp-panel,
  .tf-panel,
  .console-body,
  .modal-shell,
  .modal-inner,
  .tab-content-wrap,
  .chat-toggle-wrap,
  .back-to-top,
  .nav-overlay,
  .overlay-link,
  .overlay-foot,
  .reveal,
  .wr-word,
  .chat-msg,
  .rt-line,
  #chat-bubble {
    transition-property: opacity !important;
    transition-duration: 160ms !important;
    transition-delay: 0ms !important;
  }
  /* …all existing visibility rules (.reveal, .overlay-link, .pin-card,
        .pin-wrap from plan 001, .kt-char, .morph-canvas) stay as they are… */
}
```

Keyframe *animations* still collapse to 0.01ms (entrances land on their final frame instantly, fill-mode keeps them visible). Transitions keep only `opacity` at 160ms — every transform/backdrop/width/clip transition becomes instant, which is the correct reduced behavior for the FLIP, the console expansion, and the overlay stagger alike.

## Repo conventions to follow

- The block already carries targeted visibility rescues (`.reveal { opacity: 1 }`, `motion.css:197-201`) — extend that pattern, don't replace it.
- `src/styles/liquid.css:901-912` has its own reduced-motion block (orbs off, `--pin-scale: 1`). Leave it entirely alone; it complements rather than duplicates this one.

## Steps

1. `src/styles/motion.css:187-196`: delete the two lines `transition-duration: 0.01ms !important;` and `transition-delay: 0ms !important;` from the universal selector rule. Keep `animation-duration`, `animation-iteration-count`, `scroll-behavior`.
2. Immediately after the universal rule, insert the opacity-only transition rule from the Target block (exact selector list, exact values).
3. Confirm the pre-existing rules below it are intact, including `.reveal`, `.overlay-link`, `.pin-card`, `.kt-char`, `.morph-canvas` — and, if plan 001 has landed, `.pin-wrap { transform: none !important; }`. If 001 has not landed, this plan still works standalone; 001 adds its line afterward.
4. Do not add `transition-duration: 0.01ms` back anywhere else in the block.

## Boundaries

- Do NOT touch `src/styles/liquid.css` (its reduced-transparency and reduced-motion blocks are separate concerns) or any component JS.
- Do NOT shorten the 160ms to 0 or raise it above 200ms — 160ms matches the site's small-surface fade family (`.cp-item` 160ms).
- If the block's current contents differ from lines 187-221 as excerpted, STOP and report.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: DevTools → Rendering → emulate `prefers-reduced-motion: reduce`:
  - Open the palette (⌘K), a dossier, the console, and switch tabs: each *fades* (~160ms, confirm at 10% playback) with zero positional movement.
  - The dossier FLIP does not fly — it appears in place.
  - Scroll the page: nothing is stuck invisible (`.reveal` rescue intact); screenshots of About/Work/Contact all show content.
  - Tilt does not rotate cards (with plan 001), orb drift is off, caret/typewriter keyframes end at their final frame.
- **Done when**: under emulation, computed `transition-property` on `.cp-panel` is `opacity` with duration 160ms, and no animated surface is stranded at opacity 0.
