import React, { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { TABS, PROFILE } from '../data/portfolio.js';

/* ============================================================
   FLUID ISLAND NAV
   - Desktop: floating glass pill with magnetic tab cluster
   - Mobile: pill collapses to brand + burger; burger morphs to X
   - Burger opens a full-bleed glass sheet with staggered
     mask-reveal of the links
   ============================================================ */

export default function Nav({
  filterTab,
  onTabChange,
  konamiCount,
  foundEggs,
  eggTotal,
  eggExpanded,
  onEggToggle,
  onOpenPalette,
  soundEnabled,
  onToggleSound,
  focusMode,
  onToggleFocus,
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);
  const barRef = useRef(null);
  const overlayRef = useRef(null);

  /* Apple: the exit retraces the entry path. Keep the overlay mounted
     for the length of the exit animation instead of unmounting it
     the instant close is requested. */
  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 300);
  }, [closing]);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  // close overlay on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') requestClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, requestClose]);

  /* Dock magnification (adapted from React Bits Dock): tool buttons
     swell toward the pointer and settle back on leave. */
  const toolsRef = useRef(null);
  useEffect(() => {
    const wrap = toolsRef.current;
    if (!wrap) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const onMove = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        wrap.querySelectorAll('.nav-tool-btn, .egg-header-btn').forEach((b) => {
          const r = b.getBoundingClientRect();
          const d = Math.abs(e.clientX - (r.left + r.width / 2));
          const s = 1 + 0.22 * Math.max(0, 1 - d / 140);
          b.style.transform = `translateY(-1px) scale(${s.toFixed(3)})`;
        });
      });
    };
    const onLeave = () => {
      wrap.querySelectorAll('.nav-tool-btn, .egg-header-btn').forEach((b) => { b.style.transform = ''; });
    };
    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerleave', onLeave);
    return () => {
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // stagger the overlay links in on open; a link only becomes
  // clickable ('live') once its own entrance has finished, so an
  // invisible link can never be tapped mid-stagger
  useEffect(() => {
    if (!open || !overlayRef.current) return;
    const nodes = overlayRef.current.querySelectorAll('.overlay-link, .overlay-foot');
    nodes.forEach((n) => { n.classList.remove('in'); n.classList.remove('live'); });
    const raf = requestAnimationFrame(() => {
      nodes.forEach((n) => n.classList.add('in'));
    });
    const timers = [];
    overlayRef.current.querySelectorAll('.overlay-link').forEach((n, idx) => {
      timers.push(setTimeout(() => n.classList.add('live'), idx * 35 + 380));
    });
    const foot = overlayRef.current.querySelector('.overlay-foot');
    if (foot) timers.push(setTimeout(() => foot.classList.add('live'), 260 + 380));
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [open]);

  /* magnetic tab cluster */
  const handleMagnet = (e) => {
    const bar = barRef.current;
    if (!bar) return;
    const tabs = bar.querySelectorAll('.tab-btn');
    tabs.forEach((t) => {
      const tr = t.getBoundingClientRect();
      const dx = e.clientX - (tr.left + tr.width / 2);
      const dy = e.clientY - (tr.top + tr.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxD = 150;
      if (dist < maxD) {
        const f = (1 - dist / maxD) * 6;
        const a = Math.atan2(dy, dx);
        t.style.transform = `translate3d(${Math.cos(a) * f}px, ${Math.sin(a) * f}px, 0)`;
      } else {
        t.style.transform = '';
      }
    });
  };
  const resetMagnet = () => {
    barRef.current?.querySelectorAll('.tab-btn').forEach((t) => { t.style.transform = ''; });
  };

  const pick = (key) => {
    onTabChange(key);
    requestClose();
  };

  return (
    <>
      <div className="nav-island">
        <div className="nav-pill">
          <a className="nav-brand" href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            Harshit<span className="nb-dim"> Shyamsukha</span>
          </a>

          <div
            className="tab-bar"
            role="tablist"
            ref={barRef}
            onMouseMove={handleMagnet}
            onMouseLeave={resetMagnet}
          >
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={filterTab === t.key}
                className={`tab-btn${filterTab === t.key ? ' active' : ''}${t.key === 'void' ? ' void-tab' : ''}`}
                onClick={(e) => {
                  if (t.key === 'void' && e.shiftKey) {
                    onTabChange('void', { voidPlus: true });
                  } else {
                    onTabChange(t.key);
                  }
                }}
              >
                {t.short}
              </button>
            ))}
          </div>

          <div className="nav-tools" ref={toolsRef}>
            {onOpenPalette && (
              <button className="nav-tool-btn" onClick={onOpenPalette} title="Command palette" aria-label="Open command palette">
                <Icon name="search" size={12} />
                <span className="nav-tool-kbd">⌘K</span>
              </button>
            )}
            {onToggleFocus && (
              <button
                className={`nav-tool-btn nav-tool-focus${focusMode ? ' is-on' : ''}`}
                onClick={onToggleFocus}
                title="Focus mode (⌘⇧F)"
                aria-label="Toggle focus mode"
                aria-pressed={focusMode}
              >
                <Icon name="focus" size={12} />
              </button>
            )}
            {onToggleSound && (
              <button
                className={`nav-tool-btn${soundEnabled ? ' is-on' : ''}`}
                onClick={onToggleSound}
                title={soundEnabled ? 'Mute interface sound' : 'Enable interface sound'}
                aria-label="Toggle interface sound"
                aria-pressed={soundEnabled}
              >
                <Icon name={soundEnabled ? 'volume' : 'mute'} size={12} />
              </button>
            )}
            {konamiCount !== null && (
              <span className="konami-counter" title="Konami runs on this device">🕹 {konamiCount}</span>
            )}
            <button
              className={`egg-header-btn${eggExpanded ? ' expanded' : ''}`}
              onClick={onEggToggle}
              aria-label="Easter egg progress"
            >
              <span className="egg-icon">🥚</span>
              {eggExpanded && <span className="egg-header-count">{foundEggs}/{eggTotal}</span>}
            </button>
          </div>

          <button
            className={`nav-burger${open ? ' open' : ''}`}
            onClick={() => (open ? requestClose() : setOpen(true))}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <span className="burger-bar" />
            <span className="burger-bar" />
          </button>
        </div>
      </div>

      {open && (
        <div className={`nav-overlay${closing ? ' is-closing' : ''}`} ref={overlayRef} role="dialog" aria-modal="true" aria-label="Menu">
          <div className="overlay-inner">
            {TABS.map((t, i) => (
              <button
                key={t.key}
                className={`overlay-link${filterTab === t.key ? ' active' : ''}${t.key === 'void' ? ' void-tab' : ''}`}
                style={{ '--i': i }}
                onClick={() => pick(t.key)}
              >
                <span className="ol-idx">{String(i + 1).padStart(2, '0')}</span>
                {t.label}
              </button>
            ))}
            <div className="overlay-foot">
              <a className="btn btn-ghost" href={PROFILE.github} target="_blank" rel="noopener noreferrer">
                <span className="btn-label">GitHub</span>
                <span className="btn-icon"><Icon name="arrowUpRight" size={14} /></span>
              </a>
              <a className="btn" href="mailto:harshitshyamsukha@gmail.com">
                <span className="btn-label">Get in touch</span>
                <span className="btn-icon"><Icon name="mail" size={14} /></span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
