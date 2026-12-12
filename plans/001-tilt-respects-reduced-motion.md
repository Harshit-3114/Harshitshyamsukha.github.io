# 001 — Make card tilt respect prefers-reduced-motion

- **Status**: DONE (134a69e) — verified in Chrome: transform none + no `--tilt-x` writes under reduced-motion emulation; specular still tracks.
- **Commit**: 9c93707
- **Severity**: HIGH
- **Category**: 6. Accessibility
- **Estimated scope**: 2 files, ~15 lines

## Problem

The pointer-tilt spring in `src/hooks/useTilt.js` runs at full strength even when the user has asked for reduced motion. There is no `matchMedia` check anywhere in `src/hooks/`, and the CSS safety net targets the wrong element: `src/styles/motion.css:209-211` sets `.pin-card { transform: none !important; }`, but the tilt transform is composed on `.pin-wrap` (see `src/hooks/useTilt.js:52` — writes target `el.querySelector('.pin-wrap')` — and `src/styles/components.css:584-589`).

```js
/* src/hooks/useTilt.js:60-92 — current (abridged) */
const onMove = useCallback((e, el) => {
  if (!el) return;
  const s = ensure(el);
  /* …cancel spring, compute px/py, velocities… */
  write(el, rx, ry, -3);
  el.style.setProperty('--glass-x', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--glass-y', `${(py * 100).toFixed(1)}%`);
}, [ensure, write, max]);
```

```css
/* src/styles/motion.css:207-214 — current */
.pin-card {
  transform: none !important;
}
.pin-card.is-releasing {
  transition: box-shadow var(--dur-1) var(--ease-out) !important;
}
```

Pointer-tracked rotation plus a velocity-carrying spring release is precisely the vestibular motion the reduced-motion setting exists to prevent.

## Target

```js
/* src/hooks/useTilt.js — add near the top of the hook (after line 31) */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
```

In `onMove`: compute `px`/`py` as now, write the specular `--glass-x`/`--glass-y` as now, but skip the tilt `write(el, rx, ry, -3)` when reduced. In `onLeave`: when reduced, cancel any rAF, write zeros once, clear state, return — no spring.

```css
/* src/styles/motion.css — reduced-motion block, after the .pin-card rule */
.pin-wrap {
  transform: none !important;
}
```

## Repo conventions to follow

- `src/components/WeatherField.jsx:34` — the one existing JS reduced-motion check: `window.matchMedia?.('(prefers-reduced-motion: reduce)').matches`. Mirror it.
- The specular highlight (`--glass-x/--glass-y`, `useTilt.js:94-99`) is a light-position change, not element movement; the codebase comment already treats it as separate from the transform. Keep it running under reduced motion.

## Steps

1. `src/hooks/useTilt.js`: add the `prefersReducedMotion` helper inside `useTilt` (after `stateRef` declaration, line 31).
2. `src/hooks/useTilt.js` `onMove`: wrap only the `write(el, rx, ry, -3);` call (line 92) in `if (!prefersReducedMotion()) { … }`. Leave velocity bookkeeping and the `--glass-x/--glass-y` writes untouched.
3. `src/hooks/useTilt.js` `onLeave`: immediately after the existing `if (s.raf) cancelAnimationFrame(s.raf);` (line 106), insert:
   ```js
   if (prefersReducedMotion()) {
     write(el, 0, 0, 0);
     s.rx = 0; s.ry = 0; s.lift = 0; s.vx = 0; s.vy = 0;
     s.animating = false; s.raf = 0;
     el.classList.remove('is-releasing');
     return;
   }
   ```
4. `src/styles/motion.css`: inside the `@media (prefers-reduced-motion: reduce)` block (starts line 187), after the `.pin-card` rule (lines 209-211), add the `.pin-wrap { transform: none !important; }` rule above.

## Boundaries

- Do NOT change the spring constants (`MAX_V`, `STIFF`, `DAMP`), the velocity math, or the `--pin-scale` hover expansion (handled by CSS under reduced motion already, `liquid.css` line 910).
- Do NOT touch `ProjectCard.jsx` handlers or `components.css` `.pin-wrap` transform composition.
- If the code you find differs from the excerpts (drift since 9c93707), STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: DevTools → Rendering → emulate `prefers-reduced-motion: reduce`. Hover a project card: no rotation/lift (computed `transform` on `.pin-wrap` is `none`), but the specular highlight still follows the pointer. Leave the card: it is already at rest. Remove the emulation: tilt and spring release behave exactly as before.
- **Done when**: under reduced motion, `--tilt-x`/`--tilt-y` never change from `0deg` on pointer move (check in the Styles panel while hovering), and normal motion is unaffected.
