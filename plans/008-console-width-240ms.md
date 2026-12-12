# 008 — Console expansion: 240ms ease-out (documented width exception)

- **Status**: DONE (b22b3ba) — verified in Chrome: computed durations 0.24s / 0.24s / 0.36s.
- **Commit**: 9c93707
- **Severity**: LOW
- **Category**: 5. Performance
- **Estimated scope**: 1 file, 1 declaration (`src/styles/liquid.css:678`)

## Problem

The console shell expands by transitioning `width` over 420ms on a spring curve — a layout property, and a long one. The audit rule is "transform and opacity only," but this specific case has a documented reason the transform replacement doesn't work, so the fix here is duration + curve, with the exception recorded rather than hidden.

```css
/* src/styles/liquid.css:671-679 — current */
.console {
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(25, 27, 36, 0.94), rgba(11, 13, 19, 0.9));
  box-shadow: 0 24px 60px -24px rgba(8, 10, 17, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(24px) saturate(150%);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  transition: width 420ms var(--spring-ui), border-radius 360ms var(--spring-ui), box-shadow 360ms var(--ease-out);
}
```

The width states (`src/styles/ambience.css:440-455`): closed is `width: max-content` (intrinsic pill width), `.is-open` is `width: min(420px, calc(100vw - 32px))`. A `scaleX` stand-in would need a constant factor — but the closed width is intrinsic content width, not a fixed fraction of 420px, so any scaleX constant either squishes the header text permanently in the closed state or mis-sizes the pill. The delta is also small (one fixed element, ≤420px, bottom-left corner), which bounds the layout cost to that element's subtree.

## Target

```css
transition: width 240ms var(--ease-out), border-radius 240ms var(--ease-out), box-shadow 360ms var(--ease-out);
```

Same properties (the exception), at the standard small-surface duration with the standard curve. The console *body* already handles the content reveal separately (`opacity 220ms`, `transform 420ms var(--spring-ui)`, `liquid.css:683`) — untouched.

## Repo conventions to follow

- 240ms ease-out is the house budget for small surface state changes (`.chat-toggle-wrap`/`back-to-top` family, `liquid.css:728-739`).
- The `rt-line { min-height: 1.62em }` guard in `ambience.css` exists precisely so this width change doesn't reflow the log — that invariant is why the width exception is safe here; do not disturb it.

## Steps

1. `src/styles/liquid.css:678`: replace the transition value with the target line above. Nothing else in the `.console` rule changes.

## Boundaries

- Do NOT restructure the console shell to a fixed width, add scaleX, or touch `Console.jsx` / `.console-body` transitions.
- Do NOT change `.console.is-open` or the `max-content` closed width in `ambience.css`.
- If you find the width states differ from `ambience.css:445-446,455` as cited, STOP and report — the exception rationale depends on them.

## Verification

- **Mechanical**: `npm run lint` (0 warnings), `npm run build` (passes).
- **Feel check**: toggle the console open/closed 5× (click pill and `⌃\``-style toggle if bound): expansion completes in ~240ms, header text never squishes, log lines don't jump vertically. At 10% playback the width change is a single smooth ease-out with no spring overshoot past 420px.
- **Done when**: computed `transition-duration` for `width` on `.console` is 240ms and open/close shows no text distortion or vertical reflow.
