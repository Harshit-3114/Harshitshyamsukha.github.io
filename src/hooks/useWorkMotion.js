import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Work-grid scroll choreography:
 * - each card's cover media scales and fades in as the card
 *   rises into view (scrubbed, so it reverses on scroll-up)
 * - each card dims as it passes the top third, so the next
 *   card reads as stacking over it
 *
 * Animations are only created inside a no-preference
 * matchMedia context: reduced-motion users get the static
 * grid. Opacity (not transform) on the cell keeps this
 * independent of the filter FLIP, which animates transform
 * on the same element, and of the JS tilt on .pin-wrap.
 */
export default function useWorkMotion(ref, deps) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray('.pin-cell', root);
        cards.forEach((cell) => {
          const media = cell.querySelector('.pin-media');
          if (media) {
            gsap.fromTo(
              media,
              { scale: 0.82, opacity: 0.25 },
              {
                scale: 1,
                opacity: 1,
                ease: 'none',
                scrollTrigger: { trigger: cell, start: 'top 96%', end: 'top 62%', scrub: 1 },
              },
            );
          }
          gsap.to(cell, {
            opacity: 0.45,
            ease: 'none',
            scrollTrigger: { trigger: cell, start: 'top 38%', end: 'top 8%', scrub: 1 },
          });
        });
        ScrollTrigger.refresh();
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
