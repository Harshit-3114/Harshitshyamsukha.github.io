/**
 * THE KONAMI COUNTER
 *
 * This used to be a remote view counter, and it used to work. Then the
 * service that hosted it was shut down — its deployment now answers
 * every request with `402 DEPLOYMENT_DISABLED` and no CORS headers, so
 * the browser logged a CORS failure on every single page load and the
 * counter never once resolved.
 *
 * So the count lives here now: in this browser, on this device.
 *
 * Which is honestly what it always was. A Konami counter is not a
 * metric — it is a receipt. You pull the lever, the number goes up,
 * and nobody else's run touches yours.
 */

const KEY = 'konamiRuns';

export function getKonamiRuns() {
  try {
    const raw = Number.parseInt(localStorage.getItem(KEY) || '0', 10);
    return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  } catch {
    return 0;
  }
}

export function bumpKonamiRuns() {
  const next = getKonamiRuns() + 1;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    /* private mode — the counter is a nicety, not a requirement */
  }
  return next;
}
