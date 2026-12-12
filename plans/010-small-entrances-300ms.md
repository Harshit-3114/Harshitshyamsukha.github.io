# 010 — Minor surface entrances trimmed to 300ms

- **Status**: DONE (36d636c) — all three call sites at 300ms, curves unchanged.
- **Commit**: 9c93707
- **Severity**: LOW
- **Category**: 2. Easing & duration
- **Estimated scope**: 1 file, 3 declarations (`src/styles/liquid.css`)

## Problem

Three minor surfaces enter on 420–480ms keyframes — above the 300ms budget for UI that isn't a modal or a destination. They are all `liquidFadeUp` (opacity + 10px rise), so the fix is duration-only; the curves are right.

```css
/* src/styles/liquid.css:750 — current */
animation: liquidFadeUp 420ms var(--spring-ui) both;   /* .focus-ribbon, .idle-notif */
/* src/styles/liquid.css:777 — current */
.form-success { animation: liquidFadeUp 480ms var(--spring-ui) both; }
/* src/styles/liquid.css:797 — current */
.process-content { animation: liquidFadeUp 420ms var(--ease-out) both; }
```

## Target

```css
/* :750 */ animation: liquidFadeUp 300ms var(--spring-ui) both;
/* :777 */ .form-success { animation: liquidFadeUp 300ms var(--spring-ui) both; }
/* :797 */ .process-content { animation: liquidFadeUp 300ms var(--ease-out) both; }
```

Curves unchanged (`--spring-ui` linear() curve at 300ms still front-loads its travel; ease-out stays ease-out). The keyframe definition `liquidFadeUp` (lines 793-796) is shared and untouched.

## Repo conventions to follow

- Sibling entrances in the same block already sit at 320ms (`.chat-msg` line 722, `.cp-empty` line 651) — 300ms matches the family.
- One animation, many durations: durations are declared per call site everywhere in `liquid.css`; follow suit rather than introducing a token for three call sites.

## Steps

1. `src/styles/liquid.css:750`: `420ms` → `300ms`.
2. `src/styles/liquid.css:777`: `480ms` → `300ms`.
3. `src/styles/liquid.css:797`: `420ms` → `300ms`.

## Boundaries

- Do NOT touch `@keyframes liquidFadeUp` (lines 793-796) or the other call sites (`.chat-msg:722`, `.cp-empty:651`, `.rt-line` uses `consoleLineIn`).
- Do NOT change `.form-success` success-state styling beyond timing.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: switch Process steps — content settles in ~300ms. Submit the contact form with valid data — success block rises and settles in ~300ms. Trigger the focus ribbon (⌘⇧F focus mode) if reachable — same.
- **Done when**: computed `animation-duration` on `.process-content`, `.form-success`, `.focus-ribbon` is 300ms.
