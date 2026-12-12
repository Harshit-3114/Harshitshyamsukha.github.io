# 007 — Hover springs on the way in, snaps back on the way out; press travels

- **Status**: DONE (36d636c + amendments 1c5c688, 4a45c50) — grouped 260ms rule trimmed of the three card classes so base durations resolve as planned; transform added to .pin-card:hover transition + .about-card:active 160ms so press travels while hovered. Verified rest/hover computed durations.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 4. Interruptibility (asymmetric timing); 1. Purpose & frequency
- **Estimated scope**: 1 file (`src/styles/liquid.css`), 6 rule edits

## Problem

Hover lifts on `.about-panel` / `.about-card` / `.pin-card` transition over 440–480ms springs in **both** directions. Entering feels deliberate; leaving feels like the card is settling through mud — the surface keeps drifting for nearly half a second after the pointer is gone. Timing should be asymmetric: the system's response (exit) snaps, the delight (enter) springs.

Separately, `.pin-card:active { transform: scale(0.985) }` (`liquid.css:830`, `base.css:427-428` sets 0.99) has no `transform` in `.pin-card`'s transition list, so press feedback snaps instantly on and off while everything around it eases.

```css
/* src/styles/liquid.css:263-268 — current */
.about-panel {
  transition:
    transform 480ms var(--spring-ui),
    box-shadow 480ms var(--spring-ui),
    border-color 240ms var(--ease-out),
    background 380ms var(--ease-out);
}
```

```css
/* src/styles/liquid.css:282-286 — current */
.about-card {
  transition:
    transform 440ms var(--spring-ui),
    box-shadow 440ms var(--spring-ui),
    border-color 220ms var(--ease-out);
}
```

```css
/* src/styles/liquid.css:318-321 — current */
.pin-card {
  transition:
    box-shadow 440ms var(--spring-ui),
    border-color 240ms var(--ease-out),
    background 380ms var(--ease-out);
}
```

```css
/* src/styles/liquid.css:819-822, 831-837 — current hover rules (no transition declared) */
.pin-card:hover { border-color: rgba(255,255,255,0.88); box-shadow: var(--glass-shadow-lift), var(--glass-specular); }
.about-card:hover { box-shadow: var(--glass-shadow-lift), var(--glass-specular); }
.about-panel:hover { transform: translateY(-3px); box-shadow: var(--glass-shadow-lift), var(--glass-specular); }
```

## Target

Base rules (apply on mouse-**out**, and at rest) — fast ease-out:

```css
.about-panel {
  transition:
    transform 200ms var(--ease-out),
    box-shadow 240ms var(--ease-out),
    border-color 240ms var(--ease-out),
    background 240ms var(--ease-out);
}
.about-card {
  transition:
    transform 200ms var(--ease-out),
    box-shadow 240ms var(--ease-out),
    border-color 220ms var(--ease-out);
}
.pin-card {
  transition:
    transform 160ms var(--ease-out),
    box-shadow 240ms var(--ease-out),
    border-color 240ms var(--ease-out),
    background 240ms var(--ease-out);
}
```

Hover rules (apply while hovered, i.e. on mouse-**in**) — keep the springs:

```css
.pin-card:hover {
  transition:
    box-shadow 440ms var(--spring-ui),
    border-color 240ms var(--ease-out),
    background 380ms var(--ease-out);
}
.about-card:hover {
  transition:
    transform 440ms var(--spring-ui),
    box-shadow 440ms var(--spring-ui),
    border-color 220ms var(--ease-out);
}
.about-panel:hover {
  transition:
    transform 480ms var(--spring-ui),
    box-shadow 480ms var(--spring-ui),
    border-color 240ms var(--ease-out),
    background 380ms var(--ease-out);
}
```

Adding `transform 160ms` to `.pin-card`'s base transition makes the `:active` scale (base.css 0.99 / liquid 0.985) travel over 160ms on press *and* release instead of snapping. This is the standard CSS asymmetry pattern: the transition declared in the `:hover` rule governs entering; the base rule governs leaving.

## Repo conventions to follow

- Press feedback elsewhere: `transform 180ms var(--ease-out)` (`.btn`, `liquid.css:517`). 160ms for the card press matches.
- The hover media gate already wraps these rules (`@media (hover: hover) and (pointer: fine)`, `liquid.css:818`) — all edits stay inside it or in the base rules it overrides. Do not move anything across that boundary.
- The `--pin-scale` expansion on `.pin-wrap` (components.css:594, 420ms spring) is untouched — it is a separate element with its own settled timing.

## Steps

1. `src/styles/liquid.css:263-268` (`.about-panel`): replace transition list with the target base list.
2. `src/styles/liquid.css:282-286` (`.about-card`): replace with target base list.
3. `src/styles/liquid.css:318-321` (`.pin-card`): replace with target base list (note the added `transform 160ms var(--ease-out)` first entry).
4. `src/styles/liquid.css:819-822` (`.pin-card:hover`): append the target `transition` declaration to the existing rule.
5. `src/styles/liquid.css:831-833` (`.about-card:hover`): append target `transition`.
6. `src/styles/liquid.css:834-837` (`.about-panel:hover`): append target `transition`.

## Boundaries

- Do NOT change any hover *values* (shadows, translateY(-3px), border colors) — timing only.
- Do NOT touch `.pin-wrap`/`--pin-scale`, tilt JS, or `base.css` press scales.
- Do NOT edit `.btn`/`.tab-btn` transitions (already in budget).

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: hover an About card slowly — in springy (~440ms), move out — back at rest within ~200ms with no visible drift tail. Press and hold a project card: scale travels over ~160ms; release returns it smoothly (not a snap). Rapid in/out ×5: no stuck half-lifted state.
- **Done when**: computed `transition-duration` on `.pin-card` includes `transform` at 160ms, and leaving a hovered `.about-panel` settles its shadow within ~240ms.
