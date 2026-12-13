import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { cleanDashes } from '../lib/text.js';
import CountUp from './CountUp.jsx';

/**
 * THE REPOSITORY CONSTELLATION
 *
 * The GitHub API returns a list. A list is fine, but it is not a
 * picture of anything. This renders the same list as a field: the
 * account at the centre, every public repository orbiting it, sized
 * by stars and coloured by primary language (legend in the header).
 * The readout panel summarises the field until a node is hovered.
 *
 * The layout is deterministic, a phyllotaxis spiral, so the same
 * account always draws the same constellation. It is not a physics
 * simulation because a graph that jitters every time you look at it
 * is a graph you stop looking at. You can drag any node and it stays
 * where you put it.
 */

const HANDLE = 'Harshit-3114';

/* GitHub linguist colors for the languages this account actually
   uses; anything else falls back to a neutral grey. */
const LANG_COLORS = {
  Python: '#3572A5',
  TypeScript: '#3178c6',
  JavaScript: '#c9a227',
  'Jupyter Notebook': '#da5b0b',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#663399',
  Shell: '#89e051',
  'C++': '#f34b7d',
  C: '#6e7b8b',
  Dart: '#00b4ab',
  Vue: '#41b883',
  TeX: '#3d6117',
  Dockerfile: '#384d54',
};
const langColor = (lang) => LANG_COLORS[lang] || '#8a9199';

function layout(nodes, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.min(w, h) * 0.42;
  const n = nodes.length;
  const golden = Math.PI * (3 - Math.sqrt(5));

  return nodes.map((repo, i) => {
    /* the hub owns the centre, every node starts outside it */
    const t = (i + 1) / (n + 0.5);
    const r = maxR * Math.sqrt(t);
    const a = i * golden;
    // a slight vertical squash reads better than a perfect circle
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.78;
    const weight = Math.max(1, repo.weight ?? 1);
    return {
      ...repo,
      x,
      y,
      homeX: x,
      homeY: y,
      size: 5 + Math.min(weight, 6.5) * 2.4,
    };
  });
}

export default function Constellation({ username = HANDLE, ghStatus = { indicator: 'none' } }) {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [moved, setMoved] = useState({});
  const svgRef = useRef(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  const W = 640;
  const H = 460;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100`);
        if (!res.ok) throw new Error(String(res.status));
        const json = await res.json();
        if (!alive || !Array.isArray(json)) return;
        const clean = json
          .filter((r) => !r.fork)
          .slice(0, 24)
          .map((r) => {
            /* size encodes stars only, so the legend can say so in
               one clause; recency lives in the readout ("pushed") */
            const weight = Math.log2((r.stargazers_count || 0) + 2);
            return {
              id: r.id,
              name: r.name,
              desc: cleanDashes(r.description || 'No description yet: the code is the description.'),
              lang: r.language || '-',
              stars: r.stargazers_count || 0,
              url: r.html_url,
              pushed: r.pushed_at,
              weight,
            };
          });
        setRepos(clean);
      } catch {
        if (alive) setFailed(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [username]);

  const nodes = useMemo(() => {
    const laid = layout(repos, W, H);
    return laid.map((n) => {
      const mv = moved[n.id];
      return mv ? { ...n, x: mv.x, y: mv.y } : n;
    });
  }, [repos, moved]);

  const { topLangs, otherCount, totalStars, maxLangCount } = useMemo(() => {
    const counts = new Map();
    let stars = 0;
    nodes.forEach((n) => {
      stars += n.stars || 0;
      counts.set(n.lang, (counts.get(n.lang) || 0) + 1);
    });
    const sorted = [...counts.entries()].filter(([lang]) => lang !== '-').sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 5);
    return {
      topLangs: top,
      otherCount: sorted.slice(5).reduce((acc, [, c]) => acc + c, 0) + (counts.get('-') || 0),
      totalStars: stars,
      maxLangCount: top.length ? top[0][1] : 1,
    };
  }, [nodes]);

  const cx = W / 2;
  const cy = H / 2;

  const toLocal = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H,
    };
  };

  const onPointerDown = (e, node) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = toLocal(e);
    dragOffset.current = { x: p.x - node.x, y: p.y - node.y };
    setDragging(node.id);
    setActive(node);
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const p = toLocal(e);
    const x = Math.max(18, Math.min(W - 18, p.x - dragOffset.current.x));
    const y = Math.max(18, Math.min(H - 18, p.y - dragOffset.current.y));
    setMoved((m) => ({ ...m, [dragging]: { x, y } }));
  };

  const endDrag = () => setDragging(null);

  const degraded = ghStatus.indicator && ghStatus.indicator !== 'none';

  return (
    <section className={`constellation${degraded ? ' is-degraded' : ''}`} aria-label="Repository constellation">
      <div className="const-head">
        <div className="const-head-left">
          <span className="const-icon"><Icon name="graph" size={15} /></span>
          <div>
            <h3 className="const-title">Repository constellation</h3>
            <p className="const-sub">
              {loading
                ? 'plotting the field…'
                : failed
                  ? 'the API is out of reach: try again later'
                  : `${nodes.length} public repositories, sized by stars, coloured by language`}
            </p>
            {!loading && !failed && nodes.length > 0 && (
              <div className="const-legend" aria-hidden="true">
                {topLangs.map(([lang, count]) => (
                  <span key={lang} className="const-legend-item">
                    <span className="const-lang-dot" style={{ background: langColor(lang) }} />
                    {lang} <span className="const-legend-count">{count}</span>
                  </span>
                ))}
                {otherCount > 0 && (
                  <span className="const-legend-item">
                    <span className="const-lang-dot" style={{ background: langColor('-') }} />
                    Other <span className="const-legend-count">{otherCount}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        {degraded && (
          <span className="const-degraded" title="GitHub is degraded, so the field is dimmed">
            <span className="sb-lamp major" /> github {ghStatus.label}
          </span>
        )}
      </div>

      <div className="const-body">
        <svg
          ref={svgRef}
          className="const-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Graph of public repositories"
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
        >
          <defs>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--c-violet)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--c-violet)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx={cx} cy={cy} r="54" fill="url(#hubGlow)" />

          {nodes.map((n) => (
            <line
              key={`e-${n.id}`}
              className={`const-edge${active && active.id !== n.id ? ' dim' : ''}`}
              x1={cx} y1={cy} x2={n.x} y2={n.y}
            />
          ))}

          {nodes.map((n) => (
            <g
              key={n.id}
              className={`const-node${active?.id === n.id ? ' is-active' : ''}${dragging === n.id ? ' is-dragging' : ''}`}
              style={{ '--dot': langColor(n.lang) }}
              transform={`translate(${n.x} ${n.y})`}
              onPointerEnter={() => setActive(n)}
              onPointerDown={(e) => onPointerDown(e, n)}
              tabIndex={0}
              role="link"
              aria-label={`${n.name}: ${n.lang}, ${n.stars} stars`}
              onKeyDown={(e) => { if (e.key === 'Enter') window.open(n.url, '_blank', 'noopener'); }}
            >
              <circle className="const-halo" r={n.size + 8} />
              <circle className="const-dot" r={n.size} />
              {active?.id === n.id && (
                <text className="const-label" x={n.size + 8} y="4">{n.name}</text>
              )}
            </g>
          ))}

          <g className="const-hub" transform={`translate(${cx} ${cy})`}>
            <circle className="const-hub-ring" r="17" />
            <circle className="const-hub-dot" r="9" />
            <text className="const-hub-label" y="-26">Harshit-3114</text>
          </g>
        </svg>

        <aside className="const-readout">
          {active ? (
            <>
              <span className="const-readout-name">{active.name}</span>
              <span className="const-readout-desc">{active.desc}</span>
              <div className="const-readout-meta">
                <span className="const-chip">
                  <span className="const-lang-dot" style={{ background: langColor(active.lang) }} />
                  {active.lang}
                </span>
                <span className="const-chip">★ {active.stars}</span>
                {active.pushed && (
                  <span className="const-chip">pushed {active.pushed.slice(0, 10)}</span>
                )}
              </div>
              <a
                className="const-open"
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open on GitHub <Icon name="arrowUpRight" size={13} />
              </a>
            </>
          ) : (
            <>
              <span className="const-readout-name">The field at a glance</span>
              <div className="const-sum-stats">
                <div className="const-sum-stat">
                  <CountUp to={nodes.length} className="const-sum-num" />
                  <span className="const-sum-label">repositories</span>
                </div>
                <div className="const-sum-stat">
                  <CountUp to={totalStars} className="const-sum-num" />
                  <span className="const-sum-label">stars received</span>
                </div>
              </div>
              <div className="const-langbars">
                {topLangs.map(([lang, count]) => (
                  <div key={lang} className="const-langbar">
                    <span className="const-lang-dot" style={{ background: langColor(lang) }} />
                    <span className="const-lang-name">{lang}</span>
                    <span className="const-lang-track">
                      <span
                        className="const-lang-fill"
                        style={{ width: `${Math.round((count / maxLangCount) * 100)}%`, background: langColor(lang) }}
                      />
                    </span>
                    <span className="const-lang-count">{count}</span>
                  </div>
                ))}
              </div>
              <span className="const-readout-desc">
                Hover or tap a dot for detail. Drag any dot to rearrange the field.
              </span>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
