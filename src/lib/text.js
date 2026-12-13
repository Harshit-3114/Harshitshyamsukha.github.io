/* Visible-copy dash policy: no em/en dashes reach the page, even from
   runtime data (GitHub commit messages and repo descriptions). */
export function cleanDashes(s) {
  return String(s ?? '')
    .replace(/\s*\u2014\s*/g, ', ')
    .replace(/\u2013/g, '-')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
