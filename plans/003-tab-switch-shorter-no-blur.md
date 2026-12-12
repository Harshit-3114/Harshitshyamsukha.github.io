# 003 — Tab switches settle in 240ms with no blur pass

- **Status**: DONE (36d636c) — verified: liquidTabIn at 240ms, no filter stops, tabFade deleted (grep clean).
- **Commit**: 9c93707
- **Severity**: MEDIUM
- **Category**: 4. Interruptibility; 2. Easing & duration; 5. Performance
- **Estimated scope**: 2 files, ~15 lines removed

## Problem

Every tab switch replays a 560ms keyframe that blurs the entire content area (`filter: blur(5px)`) on top of ~29 cards that each carry their own `backdrop-filter`. It is the most expensive half-second in the app, it restarts from zero on rapid tab clicks, and it leaves dead code behind: `motion.css` still defines `.tab-content-wrap` + `tabFade`, which the later `liquid.css` rule silently overrides.

```css
/* src/styles/liquid.css:788-792 — current */
.tab-content-wrap { animation: liquidTabIn 560ms var(--spring-ui) both; }
@keyframes liquidTabIn {
  from { opacity: 0; transform: translateY(16px) scale(0.992); filter: blur(5px); }
  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
```

```css
/* src/styles/motion.css:165-178 — current, unreachable */
.tab-content-wrap {
  animation: tabFade var(--dur-3) var(--ease-out);
}
@keyframes tabFade {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}
```

## Target

```css
/* src/styles/liquid.css */
.tab-content-wrap { animation: liquidTabIn 240ms var(--ease-out) both; }
@keyframes liquidTabIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
```

And `src/styles/motion.css` loses both the `.tab-content-wrap` rule and `@keyframes tabFade` entirely (the `liquid.css` rule is the only one that can apply — it imports later, `src/index.css` order: …motion → transform → liquid → print; do not change that order).

## Repo conventions to follow

- Discrete content swaps elsewhere use short ease-out keyframes: `.chat-msg` 320ms (`liquid.css:722`), `.rt-line` 260ms (`liquid.css:686`). 240ms sits in family.
- Keyframes live next to their first use (`liquidTabIn` beside `.tab-content-wrap`); keep that placement.

## Steps

1. `src/styles/liquid.css:788`: change `560ms var(--spring-ui)` to `240ms var(--ease-out)`.
2. `src/styles/liquid.css:789-792`: replace the keyframes body with the target above (remove `scale(0.992)`, both `filter` lines; `translateY(16px)` → `translateY(10px)`).
3. `src/styles/motion.css`: delete the `.tab-content-wrap { animation: tabFade … }` rule (lines 166-168) and `@keyframes tabFade` (lines 169-178), including the `/* tab content crossfade */` comment (line 165).
4. Grep `tabFade` across `src/` — expect zero remaining references. If any exist outside the two spots above, STOP and report.

## Boundaries

- Do NOT change the CSS import order in `src/index.css`.
- Do NOT touch the reveal system (`.reveal`, `motion.css:117-149`) or card hover rules — plan 006 handles reveal timing.
- Do NOT convert this to a transition-based mount (the wrap remounts per tab; a 240ms keyframe on fresh content has nothing to retarget from).

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes); `grep -rn tabFade src/` returns nothing.
- **Feel check**: click through all 10 tabs rapidly (10 clicks in ~2s) — each content set settles within ~240ms, no full-page blur flash, no blank frame. At 10% playback speed confirm only opacity + 10px rise.
- **Done when**: computed `animation-duration` on `.tab-content-wrap` is 240ms and mid-transition screenshots show sharp (unblurred) card text.
