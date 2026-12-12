# 013 — Cards glide to their new positions when the filter changes (FLIP)

- **Status**: DONE (b22b3ba) — captureFlip wired at all four setFilterTab sites; verified in Chrome: 13 surviving cells inverted (sample translate(787px, 2795px)) on Work→AI, settle with no inline residue.
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 8. Missed opportunities (additive)
- **Estimated scope**: 1 file (`src/App.jsx`), ~30 lines. No CSS file changes.

## Problem

Switching Work filters (All → AI / Full-Stack / Client) re-renders the bento instantly: surviving cards teleport to new grid positions in a single frame, entering/leaving cards pop. The tab wrapper fade (plan 003) softens the whole-content swap but nothing explains *where each card went*.

```jsx
/* src/App.jsx:508 — current tab-selection path (abridged) */
const selectTab = (key) => { /* … */ setFilterTab(key); /* … */ };
```

```jsx
/* src/components/ProjectCard.jsx:17-19 — current */
<div
  className="pin-cell"
  data-pin-id={pin.id}
  onPointerMove={/* … */}
```

`data-pin-id` already exists on every `.pin-cell` — the FLIP has its identity anchor. `.pin-cell` itself never transforms (the tilt lives on its child `.pin-wrap`), which makes it a safe FLIP element: animating the cell's transform cannot fight the tilt, the hover `--pin-scale`, or the child's scroll-reveal.

## Target

Classic FLIP in `src/App.jsx`:

1. **Capture** (before `setFilterTab` commits): record `getBoundingClientRect()` top-left per `data-pin-id` into a ref.
2. **Play** (in a `useLayoutEffect` on `[filterTab]`, after the new DOM paints): for each surviving cell, compute delta from its recorded position, set `transform: translate(dx, dy)` with transition off, force one frame, then transition `transform 280ms var(--ease-out)` back to `''`. Clear the ref.
3. Cells with no recorded rect (newly entering) are skipped — the reveal system already fades them in. Cells whose rect didn't move are skipped.

```jsx
/* src/App.jsx — sketch of the exact shape (adapt names to the file) */
const flipRects = useRef(new Map());

const captureFlip = () => {
  flipRects.current.clear();
  document.querySelectorAll('.pin-cell[data-pin-id]').forEach((el) => {
    const r = el.getBoundingClientRect();
    flipRects.current.set(el.dataset.pinId, { x: r.left, y: r.top });
  });
};

useLayoutEffect(() => {
  if (!flipRects.current.size) return;
  const rects = flipRects.current;
  flipRects.current = new Map();
  document.querySelectorAll('.pin-cell[data-pin-id]').forEach((el) => {
    const prev = rects.get(el.dataset.pinId);
    if (!prev) return;
    const now = el.getBoundingClientRect();
    const dx = prev.x - now.x;
    const dy = prev.y - now.y;
    if (!dx && !dy) return;
    el.style.transition = 'none';
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    requestAnimationFrame(() => {
      el.style.transition = 'transform 280ms var(--ease-out)';
      el.style.transform = '';
    });
  });
}, [filterTab]);
```

Reduced motion needs no extra code: the `motion.css` reduced block's `!important` rules override the inline transition, so the glide collapses to instant. (Verify rather than assume — see below.)

## Repo conventions to follow

- The dossier FLIP in `src/components/ProjectModal.jsx:85-102` is the house pattern: measure, set inverted transform, release on double-rAF. Same shape, smaller stakes.
- `useLayoutEffect` is already used for measurement-critical work in this codebase; the play phase must be layout-effect (post-DOM, pre-paint) or the inverted frame flashes.
- Transform-only: never animate `top`/`left`.

## Steps

1. `src/App.jsx`: add `flipRects` ref + `captureFlip` helper near the other refs/state (around line 66, `filterTab` state). Confirm `useRef`/`useLayoutEffect` are imported; add `useLayoutEffect` to the import if missing.
2. Find **every** call site that changes `filterTab` for tab/filter switches: `setFilterTab('about')` (line 492), `setFilterTab('void')` (line 498), the `selectTab` body (line 508), and the hashchange handler (line 521). Insert `captureFlip();` immediately before the `setFilterTab(...)` call in the tab-switch path(s). Capture only when the target tab differs from `filterTab` and the target is a content tab rendered with `.pin-cell`s (void/about have no pin grid — capture is harmless there since the play loop finds no matching cells, but guard anyway to keep the ref clean: `if (key !== filterTab) captureFlip();`).
3. Add the `useLayoutEffect` play block from Target, keyed on `[filterTab]`.
4. Cleanup hygiene: if a captured rect's cell is mid-FLIP when another switch happens, the inline `transform` from the previous play is still on the node — `captureFlip` rects include that visual offset (rect reflects current transform), which makes the new delta correct-by-construction. After applying the inverted transform in the play phase, the rAF sets `transform = ''` — also clear `el.style.transition` in the same frame? No: leaving the inline transition is harmless (next capture overwrites), but clear both in the rAF after transition ends is complexity — instead set `el.style.transition = ''` together with `el.style.transform = ''` when applying (transition property then falls back to stylesheet; the *running* transition was already registered when transform changed... actually clearing transition in the same frame as the transform change can cancel it). **Do not clear in the rAF.** Leave inline styles; the next play overwrites `transition: none` first. This matches the sketch — follow it exactly.

## Boundaries

- Do NOT modify `ProjectCard.jsx`, `.pin-cell`/`.pin-wrap` CSS, tilt handlers, or the reveal classes.
- Do NOT FLIP the tab wrapper or headings — cells only.
- Do NOT add a FLIP library/animation dependency.
- If `filterTab` changes originate from a component other than `App.jsx` handlers listed above (find them by grepping `setFilterTab` across `src/`), wire capture into those too or STOP and report if the flow is unclear.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: Work → AI: shared cards glide diagonally to their new slots over ~280ms (screenshot at ~120ms shows them mid-flight, offset from grid); new cards fade via reveal. AI → All: cards glide back. Spam All→AI→Client→All quickly: no stuck transforms (check computed `transform` on a few `.pin-cell`s is `none` after settling), tilt still works on a mid-flight-settled card. Enable reduced motion: filter switch is instant, no glide.
- **Done when**: surviving cells visibly travel between positions on filter change, settle with `transform: none`, and rapid switching leaves no residue.
