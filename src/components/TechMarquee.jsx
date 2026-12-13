import React from 'react';

/* CSS adaptation of React Bits LogoLoop (MIT): the same endless-loop
   read with a plain translating track instead of the motion engine.
   Decorative (aria-hidden): the skills themselves are listed in the
   panels below. Pauses on hover; static under reduced motion. */
const TECH = [
  'Python', 'TypeScript', 'React', 'FastAPI', 'Node.js', 'PostgreSQL',
  'Docker', 'Kubernetes', 'PyTorch', 'LangGraph', 'GitHub Actions',
  'Supabase', 'Pandas', 'SQL', 'Bash',
];

export default function TechMarquee() {
  const items = [...TECH, ...TECH];
  return (
    <div className="tech-marquee" aria-hidden="true">
      <div className="tech-marquee-track">
        {items.map((t, i) => (
          <span key={i} className="tech-marquee-item">
            {t}
            <span className="tech-marquee-dot">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
