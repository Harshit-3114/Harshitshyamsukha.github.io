# 012 — Dossier prev/next crossfades instead of teleporting

- **Status**: DONE (b22b3ba) — with one executor deviation, verified necessary: plan's literal `key={navCount}` on both columns corrupts reconciliation (duplicate keys keep stale node); shipped `left-${navCount}`/`right-${navCount}`. Verified in Chrome: first open has no swap class; Next remounts single columns with modalSwapIn 200ms and scrollTop reset to 0.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 8. Missed opportunities (additive)
- **Estimated scope**: 2 files (`ProjectModal.jsx` state+2 handlers, `ambience.css` keyframes+class), ~25 lines

## Problem

Flipping between projects with the ‹ › buttons (or arrow keys through the same path) swaps the entire dossier content in one frame. The shell doesn't move — only the content teleports — so the eye loses its place mid-browse. The existing content fade (`flipContentIn`, `ambience.css:779-782`) is bound to `.modal-shell.is-flip .modal-inner` and runs once on open; it never replays on navigation.

```jsx
/* src/components/ProjectModal.jsx:151 — current */
<button className="modal-nav-btn prev" aria-label="Previous project" onClick={(e) => { e.stopPropagation(); onNav(-1); }}>
```

```jsx
/* src/components/ProjectModal.jsx:164-165 — current */
<div className="modal-inner">
  <div className="modal-left">
```

## Target

A 200ms blur-masked crossfade on the two content columns, retriggered per navigation by remounting them under a nav counter key. Remounting also resets the `.modal-right` scroll position for free (new DOM node starts at top) — which is the correct behavior for a new project and currently does not happen.

```css
/* src/styles/ambience.css — beside flipContentIn (line 779) */
@keyframes modalSwapIn {
  from { opacity: 0; transform: translateY(6px); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
}
.modal-swap { animation: modalSwapIn 200ms var(--ease-out) both; }
```

```jsx
/* ProjectModal.jsx */
const [navCount, setNavCount] = useState(0);
const handleNav = (dir) => { setNavCount((c) => c + 1); onNav(dir); };
```

```jsx
<button className="modal-nav-btn prev" aria-label="Previous project" onClick={(e) => { e.stopPropagation(); handleNav(-1); }}>
{/* …and next → handleNav(1) */}

<div className="modal-inner">
  <div key={navCount} className={`modal-left${navCount > 0 ? ' modal-swap' : ''}`}>
  {/* .modal-right gets the same key + conditional class */}
```

Why the `navCount > 0` gate: on first open the columns mount fresh and `flipContentIn` on `.modal-inner` already fades them in; adding `modalSwapIn` would compound two fades. The gate keeps the open animation exactly as-is and reserves the swap for actual navigation. The `key={navCount}` remount retriggers the animation on every subsequent nav (animation restarts on remount; on nav 1→2 the class is already present but the key change forces a fresh node, so it replays).

## Repo conventions to follow

- Colocate keyframes with their sibling `flipContentIn` in `ambience.css` (lines 779-782), not in `liquid.css`.
- Blur-masked crossfade values are from the audit catalog: `filter: blur(2px)` during the swap only.
- `useState` counter + handler wrapper mirrors how `ProjectModal.jsx` already wraps `requestClose`.

## Steps

1. `src/styles/ambience.css`: after `@keyframes flipContentIn` (line 782), add the `modalSwapIn` keyframes and `.modal-swap` rule from Target. (If `.modal-left`/`.modal-right` already carry an `animation` declaration anywhere, STOP and report — do not stack animations.)
2. `src/components/ProjectModal.jsx`: add `const [navCount, setNavCount] = useState(0);` and `handleNav` near the other state/handlers (beside `requestClose`). Ensure `useState` is already imported (it is — the file uses hooks).
3. Line 151: `onNav(-1)` → `handleNav(-1)`. Line 349: `onNav(1)` → `handleNav(1)`. (There may be keyboard arrow handling calling `onNav` too — grep `onNav(` in the file; route those through `handleNav` as well. If keyboard nav lives in `App.jsx`, leave it — scope is this file; note it in your report if found.)
4. Line 165 `.modal-left`: add `key={navCount}` and conditional `modal-swap` class per Target. Apply the same to the `.modal-right` element (find its opening tag in the same return block).
5. Do not add scrollTop management — the key remount resets it. Verify that claim in step-check (below) rather than adding code.

## Boundaries

- Do NOT touch the FLIP shell logic (`shellClass`, `flip` state, `is-flip`/`is-closing` classes), `flipContentIn`, or shell transitions.
- Do NOT change what `onNav` does in `App.jsx`, list order, or wrap-around behavior.
- Do NOT animate `.modal-inner` itself (its animation is owned by the open path).

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: open any dossier (card click — FLIP unchanged, no double fade). Press next 5× rapidly: each project crossfades in ~200ms with a slight blur that clears; earlier presses retarget cleanly (remount per press, no queued animation). Scroll `.modal-right` down, press next: new project starts at the top. Close and reopen a different card: open animation identical to before, no swap fade on first paint.
- **Done when**: navigation swaps show the blur-masked fade, first-open shows only `flipContentIn`, and `.modal-right` scroll resets on nav.
