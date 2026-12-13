import React, { useEffect, useRef, useState } from 'react';

/* Adapted from React Bits BlurText (MIT): word-by-word blur reveal on
   entry, without the motion library. Reduced motion still reveals
   (the global reduced-motion CSS collapses the transitions). */
export default function BlurText({ text = '', className = '', delay = 90, blur = 8 }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const words = String(text).split(' ');
  return (
    <span ref={ref} className={`blur-text${inView ? ' is-in' : ''} ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span
              className="blur-word"
              style={{ transitionDelay: `${i * delay}ms`, '--blur-word-blur': `${blur}px` }}
            >
              {w}
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
