import React, { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { cleanDashes } from '../lib/text.js';
import CountUp from './CountUp.jsx';

/**
 * REPOSITORIES BY LANGUAGE
 *
 * The GitHub API returns a list. A list grouped by primary language,
 * with stars and last-push dates, says in three seconds what a dot
 * field never could: where the work is, and in what. Every row is a
 * link. (This replaced an earlier force-field visualization whose
 * dots encoded nothing a grouped list does not say better.)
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

export default function Constellation({ username = HANDLE, ghStatus = { indicator: 'none' } }) {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selLang, setSelLang] = useState(null);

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
          .map((r) => ({
            id: r.id,
            name: r.name,
            desc: cleanDashes(r.description || 'No description yet: the code is the description.'),
            lang: r.language || '-',
            stars: r.stargazers_count || 0,
            url: r.html_url,
            pushed: r.pushed_at,
          }));
        setRepos(clean);
      } catch {
        if (alive) setFailed(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [username]);

  const groups = useMemo(() => {
    const byLang = new Map();
    repos.forEach((r) => {
      if (!byLang.has(r.lang)) byLang.set(r.lang, []);
      byLang.get(r.lang).push(r);
    });
    return [...byLang.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([lang, items]) => ({ lang, items }));
  }, [repos]);

  const totalStars = useMemo(() => repos.reduce((acc, r) => acc + (r.stars || 0), 0), [repos]);
  const maxLangCount = groups.length ? groups[0].items.length : 1;
  const activeGroup = groups.find((g) => g.lang === selLang) || groups[0] || null;

  const degraded = ghStatus.indicator && ghStatus.indicator !== 'none';

  return (
    <section className={`constellation${degraded ? ' is-degraded' : ''}`} aria-label="Repositories by language">
      <div className="const-head">
        <div className="const-head-left">
          <span className="const-icon"><Icon name="graph" size={15} /></span>
          <div>
            <h3 className="const-title">Repositories by language</h3>
            <p className="const-sub">
              {loading
                ? 'loading repositories…'
                : failed
                  ? 'the API is out of reach: try again later'
                  : `${repos.length} public repositories across ${groups.length} languages, most recently updated first`}
            </p>
          </div>
        </div>
        {degraded && (
          <span className="const-degraded" title="GitHub is degraded, so this data may be stale">
            <span className="sb-lamp major" /> github {ghStatus.label}
          </span>
        )}
      </div>

      <div className="const-body">
        <div className="repo-groups">
          {loading && <p className="const-readout-desc">loading repositories…</p>}
          {failed && (
            <p className="const-readout-desc">
              Could not load repositories right now. They are all on{' '}
              <a href={`https://github.com/${username}`} target="_blank" rel="noopener noreferrer">GitHub</a>.
            </p>
          )}
          {!loading && !failed && groups.length > 0 && (
            <div className="repo-langbar" role="group" aria-label="Filter repositories by language">
              {groups.map((g) => (
                <button
                  key={g.lang}
                  type="button"
                  className={`repo-lang-pill${activeGroup && g.lang === activeGroup.lang ? ' is-active' : ''}`}
                  aria-pressed={Boolean(activeGroup && g.lang === activeGroup.lang)}
                  onClick={() => setSelLang(g.lang)}
                >
                  <span className="const-lang-dot" style={{ background: langColor(g.lang) }} />
                  {g.lang === '-' ? 'No language' : g.lang}
                  <span className="repo-lang-count">{g.items.length}</span>
                </button>
              ))}
            </div>
          )}
          {activeGroup && activeGroup.items.map((r) => (
            <a key={r.id} className="repo-row" href={r.url} target="_blank" rel="noopener noreferrer">
              <span className="repo-row-main">
                <span className="repo-row-name">{r.name}</span>
                <span className="repo-row-desc">{r.desc}</span>
              </span>
              <span className="repo-row-meta">
                {r.stars > 0 && <span>★ {r.stars}</span>}
                <span>{r.pushed ? r.pushed.slice(0, 10) : ''}</span>
              </span>
            </a>
          ))}
        </div>

        <aside className="const-readout">
          <span className="const-readout-name">At a glance</span>
          <div className="const-sum-stats">
            <div className="const-sum-stat">
              <CountUp to={repos.length} className="const-sum-num" />
              <span className="const-sum-label">repositories</span>
            </div>
            <div className="const-sum-stat">
              <CountUp to={totalStars} className="const-sum-num" />
              <span className="const-sum-label">stars received</span>
            </div>
          </div>
          <div className="const-langbars">
            {groups.slice(0, 5).map((g) => (
              <button
                key={g.lang}
                type="button"
                className={`const-langbar${activeGroup && g.lang === activeGroup.lang ? ' is-active' : ''}`}
                aria-pressed={Boolean(activeGroup && g.lang === activeGroup.lang)}
                onClick={() => setSelLang(g.lang)}
              >
                <span className="const-lang-dot" style={{ background: langColor(g.lang) }} />
                <span className="const-lang-name">{g.lang === '-' ? 'None' : g.lang}</span>
                <span className="const-lang-track">
                  <span
                    className="const-lang-fill"
                    style={{ width: `${Math.round((g.items.length / maxLangCount) * 100)}%`, background: langColor(g.lang) }}
                  />
                </span>
                <span className="const-lang-count">{g.items.length}</span>
              </button>
            ))}
          </div>
          <span className="const-readout-desc">
            Click a repository to open it on GitHub. Dates are the last push to default branch.
          </span>
        </aside>
      </div>
    </section>
  );
}
