import React, { useId } from 'react';

/* Adapted from React Bits CircularText (MIT): SVG textPath ring with a
   CSS rotation (no motion springs, no drag physics). The ring pauses
   on hover and is static under reduced motion (see components.css). */
export default function CircularText({ text, size = 112, duration = 18, className = '', children }) {
  const id = `circ-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className={`circular-badge ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" style={{ animationDuration: `${duration}s` }} aria-hidden="true">
        <defs>
          <path id={id} d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" fill="none" />
        </defs>
        <text>
          <textPath href={`#${id}`} textLength="225" lengthAdjust="spacingAndGlyphs">
            {text}
          </textPath>
        </text>
      </svg>
      {children}
    </div>
  );
}
