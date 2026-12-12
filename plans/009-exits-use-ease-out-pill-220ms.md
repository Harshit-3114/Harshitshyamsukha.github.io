# 009 — Exits use the strong ease-out token; tab pill at 220ms

- **Status**: DONE (36d636c + 1c5c688) — pill 220ms; overlayOut/modal-close + closing inner fade on ease-out. Residual ease-soft only on ambient pulses (sbPulse, nowPulse) and the protected spectacle rules.
- **Commit**: 9c93707
- **Severity**: LOW
- **Category**: 7. Cohesion & tokens; 2. Easing & duration
- **Estimated scope**: 2 files, 4 declarations
- **Depends on**: 005 (plan 005 already converts the overlay-link exit lines `nav.css:292-295` to ease-out — if 005 landed first, skip step 2 here)

## Problem

Exit paths are where easing matters most — the user is watching the element leave — yet three of them use `--ease-soft: cubic-bezier(0.4, 0, 0.2, 1)` (the weaker Material standard curve) instead of the repo's strong `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (`tokens.css:194-196`). The tab pill that morphs behind the active nav tab also takes 380ms (`--dur-2`) on every tab click.

```css
/* src/styles/nav.css:240-242 — current */
.nav-overlay.is-closing {
  animation: overlayOut var(--dur-2) var(--ease-soft) both;
}
```

```css
/* src/styles/ambience.css:773-775 — current */
.modal-shell.is-flip.is-closing {
  transition: transform 420ms var(--ease-soft);
}
```

```css
/* src/styles/nav.css:100-102 — current */
transition:
  opacity var(--dur-2) var(--ease-out),
  transform var(--dur-2) var(--ease-snap);
```

## Target

```css
/* nav.css:241 */  animation: overlayOut var(--dur-2) var(--ease-out) both;
/* ambience.css:774 */ transition: transform 420ms var(--ease-out);
/* nav.css:100-102 */
transition:
  opacity 220ms var(--ease-out),
  transform 220ms var(--ease-snap);
```

`--ease-snap` (`cubic-bezier(0.32, 0.72, 0, 1)`) stays on the pill's transform — it is the drawer curve and correct for a morph; only its duration drops from `--dur-2` (380ms) to 220ms, matching other small nav movements (`--dur-1` 180ms family).

## Repo conventions to follow

- `--ease-out` is the default exit curve everywhere else (`.cp-overlay`, `.console-body`, modal shell enter). These three `ease-soft` exits are the outliers.
- `--ease-soft` itself stays in `tokens.css` — it is still used deliberately for fades (`ambience.css:344,352,359` status-bar icon fades). Token consolidation ≠ token deletion.

## Steps

1. `src/styles/nav.css:241`: `var(--ease-soft)` → `var(--ease-out)` in the `.nav-overlay.is-closing` animation.
2. `src/styles/nav.css:292-295` (`.nav-overlay.is-closing .overlay-link`): if plan 005 has NOT landed, change all three `var(--ease-soft)` to `var(--ease-out)` (durations per 005's target if it has). If 005 has landed, this step is already done — verify and skip.
3. `src/styles/ambience.css:774`: `var(--ease-soft)` → `var(--ease-out)`.
4. `src/styles/nav.css:100-102`: replace durations with the target (220ms both properties, curves unchanged).

## Boundaries

- Do NOT change `--ease-soft`'s definition or its uses at `ambience.css:344,352,359` (status bar) or `motion.css` keyframe call sites.
- Do NOT touch the spectacle shake curve (`ambience.css:796`, hand-tuned `cubic-bezier(0.36, 0.07, 0.19, 0.97)`) or `.is-snapped` filter timing (line 812) — easter-egg territory, settled.
- Do NOT alter durations of overlay/modal exits beyond the easing swap (420ms sheet-close and `--dur-2` overlay-out are in budget).

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes). `grep -n "ease-soft" src/styles/nav.css src/styles/ambience.css` shows only the status-bar lines (344/352/359) remaining.
- **Feel check**: switch tabs rapidly — the pill catches up within ~220ms per click with no lag trail. Open/close the mobile menu and the dossier repeatedly: exits start immediately (strong ease-out front-loads) instead of easing in softly.
- **Done when**: no `ease-soft` remains on an exit path in nav/ambience CSS, and the tab pill's computed transform duration is 220ms.
