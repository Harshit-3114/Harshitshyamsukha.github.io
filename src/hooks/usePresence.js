import { useEffect, useState } from 'react';

/**
 * ENTER AND EXIT, SYMMETRICALLY.
 *
 * A conditional React render normally gives an entrance for free and
 * no exit at all: the element vanishes before its last frame can be
 * seen. This keeps the surface mounted for the exit, and exposes a
 * `visible` flag the CSS can transition from.
 *
 * The first frame is always `visible: false`, even when the surface
 * starts open, so enter and exit travel the same path in opposite
 * directions. Nothing is locked while the transition runs.
 */
export default function usePresence(open, duration = 320) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    let next = 0;
    let timer = 0;

    if (open) {
      frame = requestAnimationFrame(() => {
        setMounted(true);
        next = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      frame = requestAnimationFrame(() => setVisible(false));
      timer = setTimeout(() => setMounted(false), duration);
    }

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(next);
      clearTimeout(timer);
    };
  }, [open, duration]);

  return { mounted: open || mounted, visible: open && visible };
}
