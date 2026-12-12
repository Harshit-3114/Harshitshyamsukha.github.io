# 011 — Measure per-card backdrop blur cost; trim only if it drops frames

- **Status**: DONE — no change, blur18 vs blur12 A/B scroll segments (n=5 each) show no measurable trim improvement; see Measurement below
- **Commit**: 9c93707
- **Severity**: LOW
- **Category**: 5. Performance
- **Estimated scope**: measurement (no code) or 1 declaration in `src/styles/liquid.css:332`

## Problem

Every project card renders its inner surface with its own live `backdrop-filter`:

```css
/* src/styles/liquid.css:332-333 — current */
backdrop-filter: blur(18px) saturate(155%);
-webkit-backdrop-filter: blur(18px) saturate(155%);
```

On the Work tab that is ~29 simultaneous backdrop blurs painting over the animated light field (orbs, grain, weather canvas). The glass material is a settled design brief, so this plan does not remove it — it measures whether it visibly costs frames during scroll, and trims the two cheapest knobs only if it does. **Feel/performance here cannot be judged from code alone; the measurement is the deliverable.**

## Target

- If scroll is clean: **no code change**. Record the trace numbers in this plan's Status line as `DONE — no change, <evidence>`.
- If scroll shows backdrop-attributable jank: change line 332-333 to `blur(12px) saturate(120%)` (both prefixed declarations), re-trace, and keep the change only if the jank measurably improves and the cards still read as glass.

## Repo conventions to follow

- The shared token `--glass-blur: 22px` (`liquid.css:31`) governs nav/panels and is **not** in scope; the card rule hardcodes its own 18px/155% — that hardcode is the only thing this plan may touch.
- Mobile already drops the token to 16px (`@media (max-width: 768px)`, `liquid.css` line ~877) — precedent that blur radius is a perf dial in this codebase.

## Steps

1. Serve the production build (`npm run build`, then any static server on `dist/`). Open the Work tab in Chrome at 1440×900.
2. DevTools → Performance: record 10 seconds of continuous slow scrolling (top to bottom and back, steady pace — no scrollbar dragging). Note: long tasks (>50ms), dropped-frame count, and whether entries attribute to `backdrop-filter`/paint/composite.
3. Also record a 5-second idle on Work (no scroll) as baseline — backdrop blur costs mostly appear during damage/repaint, i.e. scroll and hover.
4. **If** dropped frames cluster during scroll: apply the 12px/120% trim to `liquid.css:332-333`, rebuild, re-record the same scroll. Compare dropped-frame counts.
5. Record both traces' numbers (dropped frames, worst long task) in this plan file under a `## Measurement` heading you add at the end, then set Status accordingly.

## Boundaries

- Do NOT touch `--glass-blur`/`--glass-saturate` tokens, `.pin-card` shell background, or any panel's blur.
- Do NOT remove backdrop-filter from cards entirely — the glass brief wins unless measurement is damning (worst long task >100ms attributable to paint on an ordinary scroll).
- Do NOT commit trace files or screenshots into the repo; numbers only, in this plan file.

## Verification

- **Mechanical**: if the trim was applied — `npm run lint` (0 warnings), `npm run build` (passes), and the Work tab still shows the light-field orbs refracted through cards in a screenshot.
- **Feel check**: after any trim, hover/scroll Work for 30s: cards still catch light on hover (specular `::after` unaffected), no visible banding where blur drops.
- **Done when**: this plan file contains recorded before numbers and a Status of either `DONE — no change` (with evidence) or `DONE — trimmed to 12px/120%` (with before/after numbers).

## Measurement

Measured 2026-12-12 in the `anim-batch-c` worktree against the production build
(`npm run build`, served from `dist/` on 127.0.0.1:4186), driven by headless
Chrome (`--headless=new`, window 1440×900, actual `innerHeight` 804) over CDP.
WebGL renderer reported by the page: ANGLE / Intel Iris Xe (D3D11) — a real GPU
path, not SwiftShader. Work tab: 44 `.pin-cell` / `.pin-card-inner` elements,
page height 7501px.

Method per segment (10s scroll, steady pace: `scrollTo` stepped 140px every
100ms, top↔bottom; 5s idle baseline for the idle run):

- Frame timing from an in-page `requestAnimationFrame` timestamp log sampled
  via CDP; dropped frames estimated as Σ(round(Δ/16.666)−1) over Δ>25ms.
- Long tasks from an in-page `PerformanceObserver('longtask')`.
- `Performance.getMetrics` was sampled per segment, but this Chrome build
  exposes no `DroppedFrameCount`/`JankCount` keys (null deltas), so the rAF /
  longtask numbers above are the recorded ones.
- CDP `Tracing.start` was attempted three ways (legacy categories +
  `ReportEvents`; `traceConfig.recordUntilFull`; `ReturnAsStream`). The start
  calls were accepted but delivered **0 trace events**, and stream fetching
  failed with `'Tracing.streamResourceContent' wasn't found`. No DevTools
  trace-event attribution was therefore available in this environment;
  attribution is instead from the in-page A/B below (identical scroll,
  only the card `backdrop-filter` value changed via an injected override
  style — no file changes during measurement).

Important premise caveat: as built, this Chrome renders the cards with
**no** backdrop blur natively. The bundled CSS keeps only
`-webkit-backdrop-filter:blur(18px) saturate(155%)` (the unprefixed
declaration is dropped by the CSS minifier; 5 such `-webkit-` occurrences,
0 unprefixed), and this Chrome reports
`CSS.supports('-webkit-backdrop-filter','blur(18px)') === false` with
computed `backdropFilter: none` on all 44 `.pin-card-inner` elements
(`prefers-reduced-transparency: reduce` was false, so the reduced-transparency
override in `liquid.css` was not the cause). Each A/B variant was therefore
forced with an injected `!important` style carrying both declarations, to
measure the intended source values. The native (as-built, none) scroll in
run A gave 50.6fps / 522 frames / worst interval 84ms / 0 long tasks,
consistent with the injected-`none` segments below.

Results (means over runs; 10s scroll segments, fps = frames/frame-span):

| variant | runs | frames (mean, range) | fps mean | dropped est. mean | intervals >34ms mean | intervals >50ms mean | worst interval mean | long tasks |
|---|---|---|---|---|---|---|---|---|
| `blur(18px) saturate(155%)` (current) | 5 | 315 (295–334) | 30.6 | 304 | 49 | 8 | 90ms (max 133ms) | 0 in all 5 runs |
| `blur(12px) saturate(120%)` (trim candidate) | 5 | 326 (264–432) | 31.6 | 293 | 55 | 9 | 90ms (max 117ms) | 1×68ms, 1×66ms, else 0 |
| `none` (attribution control) | 3 | 517 (458–600) | 50.2 | 102 | 4 | 1 | 67ms | 0 |

Idle baseline (5s, forced blur18): 236 frames over a 6.67s span (harness
overhead included), worst interval 66ms, 1 interval >50ms, 0 long tasks —
so most of the scroll-segment cost is scroll/damage repaint, not idle.

Verdict: **no trim applied.** Backdrop blur is attributable in general
(`none` averages ~64% more frames and ~12× fewer >34ms intervals than
blur18), but the proposed 12px/120% trim does **not** measurably improve
on 18px/155%: averages are within run-to-run variance, >34ms intervals are
worse on average for the trim (55 vs 49), paired runs are inconsistent
(trim better in one session, worse in two counterbalanced sessions), and
the only long tasks observed (68ms, 66ms) occurred during trim runs. The
plan's keep-criterion ("keep only if the jank measurably improves") is not
met, and the >100ms attributable-long-task threshold for considering
removal was not reached (worst long task anywhere: 68ms; blur18 runs: none).
`src/styles/liquid.css` `.pin-card-inner` is unchanged (still
`blur(18px) saturate(155%)`, both declarations; lines 333–334 in this tree).
The minifier dropping the unprefixed `backdrop-filter` declaration is a
separate pre-existing build-pipeline issue, out of scope for this plan.

## Addendum — post-plan-014 re-measurement (2026-12-12)

Plan 014 restored the unprefixed `backdrop-filter` in the production CSS
(step 2, declaration fix only — see plan 014 / commit message for dist
counts; LightningCSS re-adds `-webkit-backdrop-filter` for its Safari 16
targets, so dist now carries both forms). In the same headless Chrome
(ANGLE / Intel Iris Xe, 1440×900 window, `innerHeight` 804, Work tab
44 `.pin-card-inner`, page height 7501px) the cards now compute
`backdropFilter: blur(18px) saturate(1.55)` natively — no injected
override needed — and `CSS.supports('backdrop-filter','blur(18px)')`
is `true`.

Re-ran this plan's scroll method unchanged (production build served on
127.0.0.1:4186, CDP-driven, 10s segments, `scrollTo` stepped 140px
every 100ms top↔bottom, rAF log + `PerformanceObserver('longtask')`,
`screenshot before sampling`):

| variant (native, this session) | runs | frames (mean, range) | fps mean | dropped est. mean | intervals >34ms mean | intervals >50ms mean | worst interval mean | long tasks |
|---|---|---|---|---|---|---|---|---|
| `blur(18px) saturate(155%)` (now native) | 5 | 261.8 (222–298) | 26.3 | 337.4 | 96.6 | 48.8 | 96.8ms (max 167ms) | 0 in all 5 runs |

A second, interleaved A/B pass in the same harness (3 runs each,
palindromic order, injected `!important` overrides only to set the
variant; computed values verified per run) gave: native 18px —
325.3 frames (278–371), 32.6fps, dropped 274.3, >34ms 53, >50ms 21,
worst 78ms, 0 long tasks; trim 12px/120% — 359.3 frames (263–414),
36.0fps, dropped 240.7, >34ms 39.7, >50ms 18.3, worst 78ms, 0 long
tasks; `none` control — 377.3 frames (320–478), 37.7fps. Adjacent
pairs were inconsistent (e.g. run 1 native 27.9fps vs run 2 trim
26.3fps) and fps trended upward over the session regardless of
variant, so the trim shows no consistent paired improvement —
mirroring the original verdict above.

Verdict unchanged: **no trim applied.** No long task >50ms occurred
in any of the 14 post-fix segments, and native fps (26.3 in the first
pass, 32.6 in the A/B pass) brackets this plan's original blur18
baseline of 30.6fps — no fps collapse attributable to the restored
real blur. `.pin-card-inner` remains `blur(18px) saturate(155%)`
(authored unprefixed-only after plan 014; both forms present in dist).
