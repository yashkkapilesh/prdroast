// README badge helpers (shields.io static badge + endpoint JSON).

/**
 * Badge colour for a score.
 * @param {number} score
 */
export function badgeColor(score) {
  if (score >= 90) return 'brightgreen';
  if (score >= 80) return 'green';
  if (score >= 70) return 'yellowgreen';
  if (score >= 60) return 'yellow';
  if (score >= 40) return 'orange';
  return 'red';
}

/**
 * Escape a string for a shields.io static badge path segment.
 * @param {string} s
 */
function shieldsEscape(s) {
  return encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
}

/**
 * Static badge URL + markdown.
 * @param {number} score
 * @param {{label?: string, link?: string}} [opts]
 */
export function badge(score, opts = {}) {
  const label = opts.label ?? 'PRD score';
  const message = String(score);
  const color = badgeColor(score);
  const url = `https://img.shields.io/badge/${shieldsEscape(label)}-${shieldsEscape(message)}-${color}`;
  const link = opts.link ?? 'https://github.com/yashkkapilesh/prdroast';
  return { label, message, color, url, markdown: `[![${label}: ${message}](${url})](${link})` };
}

/**
 * shields.io endpoint JSON (https://shields.io/badges/endpoint-badge).
 * @param {number} score
 * @param {string} [label]
 */
export function badgeEndpoint(score, label = 'PRD score') {
  return { schemaVersion: 1, label, message: String(score), color: badgeColor(score) };
}
