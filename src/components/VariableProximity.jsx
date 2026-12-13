import React, { useEffect, useRef } from 'react';

/* Adapted from React Bits VariableProximity (MIT): letter weight
   follows pointer distance. Slimmed to container-scoped listeners
   (no window listeners) and a single wght axis. */
export default function VariableProximity({
  label = '',
  className = '',
  radius = 110,
  fromWght = 340,
  toWght = 720,
}) {
  const rootRef = useRef(null);
  const letterRefs = useRef([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const levels = new Map();
    let raf = 0;
    let px = -9999;
    let py = -9999;
    let active = false;
    let anchors = null;

    const measureAnchors = () => {
      anchors = letterRefs.current.map((el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    };

    const tick = () => {
      raf = 0;
      let settling = false;
      if (!anchors) measureAnchors();
      letterRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = anchors?.[i];
        const d = a ? Math.hypot(px - a.x, py - a.y) : 9999;
        const target = !active || d >= radius ? 0 : 1 - d / radius;
        const cur = levels.get(i) || 0;
        const next = cur + (target - cur) * 0.2;
        levels.set(i, next);
        el.style.fontVariationSettings = `'wght' ${Math.round(fromWght + (toWght - fromWght) * next)}`;
        if (Math.abs(target - next) > 0.004) settling = true;
      });
      if (settling || active) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => {
      px = e.clientX;
      py = e.clientY;
      active = true;
      wake();
    };
    const onLeave = () => {
      active = false;
      wake();
    };
    const onScroll = () => {
      anchors = null;
      if (active) wake();
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
    };
  }, [radius, fromWght, toWght]);

  const words = String(label).split(' ');
  let li = 0;
  return (
    <span ref={rootRef} className={`var-prox ${className}`}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        {words.map((word, wi) => (
          <React.Fragment key={wi}>
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
              {[...word].map((ch, ci) => {
                const idx = li;
                li += 1;
                return (
                  <span
                    key={ci}
                    ref={(el) => {
                      letterRefs.current[idx] = el;
                    }}
                    style={{ display: 'inline-block', fontVariationSettings: `'wght' ${fromWght}` }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
            {wi < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
