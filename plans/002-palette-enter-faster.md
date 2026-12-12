# 002 — Command palette enters in 200ms, not 440ms

- **Status**: DONE (36d636c) — verified in Chrome: panel transitions transform 200ms / opacity 140ms.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 1. Purpose & frequency; 2. Easing & duration
- **Estimated scope**: 1 file, 3 declarations

## Problem

The ⌘K command palette is the most frequently keyboard-invoked surface in the app, yet it enters on a 440ms spring-sheet scale over a full-viewport backdrop-blur *transition* — the slowest possible way to show a search box. Input is focused immediately, so it doesn't block, but every open/close feels like wading.

```css
/* src/styles/liquid.css:611-633 — current */
.cp-overlay {
  background: rgba(20, 22, 31, 0.24);
  backdrop-filter: blur(0px) saturate(100%);
  -webkit-backdrop-filter: blur(0px) saturate(100%);
  opacity: 0;
  transition: opacity 260ms var(--ease-out), backdrop-filter 360ms var(--ease-out);
}
.cp-panel {
  /* … */
  opacity: 0;
  transform: translateY(-18px) scale(0.96);
  transform-origin: top center;
  transition: transform 440ms var(--spring-sheet), opacity 220ms var(--ease-out);
}
.cp-overlay.is-visible { opacity: 1; backdrop-filter: blur(18px) saturate(130%); -webkit-backdrop-filter: blur(18px) saturate(130%); }
.cp-overlay.is-visible .cp-panel { opacity: 1; transform: translateY(0) scale(1); }
```

## Target

```css
.cp-overlay {
  transition: opacity 160ms var(--ease-out);   /* backdrop-filter no longer transitioned */
}
.cp-panel {
  transform: translateY(-8px) scale(0.97);
  transition: transform 200ms var(--ease-out), opacity 140ms var(--ease-out);
}
```

`backdrop-filter` still applies in `.is-visible`, just instantly — a frosted dim appearing with the fade is fine and far cheaper than animating blur over the whole viewport for 360ms. The panel unmount is governed by `usePresence(paletteOpen, 280)` in `src/App.jsx`, so 200ms ≤ 280ms keeps the exit fully visible.

## Repo conventions to follow

- Small keyboard surfaces in this codebase use 160-200ms `--ease-out`: `.cp-item` (`liquid.css:641`, 160ms), `.btn` transform (`liquid.css:517`, 180ms). Match them.
- Presence/exit symmetry: `src/hooks/usePresence.js` — never let a transition exceed its presence duration.

## Steps

1. `src/styles/liquid.css:616`: change the `.cp-overlay` transition to `transition: opacity 160ms var(--ease-out);` (remove `backdrop-filter 360ms …` from the list; keep the `backdrop-filter: blur(0px)…` resting declaration as-is).
2. `src/styles/liquid.css:627`: change `transform: translateY(-18px) scale(0.96);` to `transform: translateY(-8px) scale(0.97);`.
3. `src/styles/liquid.css:629`: change the `.cp-panel` transition to `transition: transform 200ms var(--ease-out), opacity 140ms var(--ease-out);`.

## Boundaries

- Do NOT touch `.cp-panel` background, blur radius, shadow, or the `.void-theme .cp-panel` override (line 631).
- Do NOT change `usePresence` durations in `App.jsx` or anything in `CommandPalette.jsx`.
- Do NOT shorten `.tf-panel` (line 666) in this plan — separate surface, separate decision.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: press ⌘K 20 times rapidly — the panel tracks every toggle with no stuck mid-states (transitions retarget). At 10% playback speed the panel travels 8px and scales 0.97→1, no 18px drop. Close with Esc: exit retraces in ≤200ms and the element is gone by ~280ms.
- **Done when**: computed `transition-duration` on `.cp-panel` reads 200ms/140ms and rapid ⌘K mashing never leaves a half-open panel.
