/**
 * Watchlist / blocklist.
 *
 * Analysts and managers add entries (IBAN, device, IP, country, merchant,
 * customer). Entries feed the same evaluate() pipeline as rules:
 *   - `watch`  → +20 risk points and a "Watchlisted" flag
 *   - `block`  → forced to critical and a "Blocklisted" flag
 * Adding an entry re-flags matching transactions instantly, existing and future.
 */
import { riskLevelFromScore } from './rules.js';

export const WATCH_KINDS = ['iban', 'device', 'ip', 'country', 'merchant', 'customer'];

// Seed entries chosen to match some existing demo data so the feature isn't empty.
export const WATCHLIST = [
  { id: 'wl-1', kind: 'country', value: 'Nigeria',         severity: 'block', reason: 'High-risk fraud corridor',             addedBy: 'Layla Hassan',   addedAt: '2024-06-10 08:15', active: true },
  { id: 'wl-2', kind: 'ip',      value: '185.220.101.45',  severity: 'block', reason: 'Known Tor exit node',                  addedBy: 'Noor Al-Ansari', addedAt: '2024-06-11 14:02', active: true },
  { id: 'wl-3', kind: 'device',  value: 'Burner Phone',    severity: 'watch', reason: 'Throwaway device pattern',             addedBy: 'Noor Al-Ansari', addedAt: '2024-06-12 09:40', active: true },
  { id: 'wl-4', kind: 'country', value: 'Russia',          severity: 'watch', reason: 'Elevated cross-border fraud',          addedBy: 'Layla Hassan', addedAt: '2024-06-12 16:20', active: true },
];

function norm(s) { return String(s || '').trim().toLowerCase(); }
function stripSpaces(s) { return norm(s).replace(/\s+/g, ''); }

export function watchlistMatches(entry, tx) {
  if (!entry.active) return false;
  const v = norm(entry.value);
  if (!v) return false;
  switch (entry.kind) {
    case 'iban':     return stripSpaces(tx.iban).includes(stripSpaces(entry.value));
    case 'device':   return norm(tx.device).includes(v);
    case 'ip':       return norm(tx.ip) === v;
    case 'country':  return norm(tx.country) === v;
    case 'merchant': return norm(tx.merchant).includes(v);
    case 'customer': return norm(tx.customerName).includes(v) || norm(tx.customerId) === v;
    default:         return false;
  }
}

/** Apply watchlist effects on top of rule-evaluated transactions. */
export function applyWatchlist(txns, watchlist) {
  const active = (watchlist || []).filter(e => e.active);
  if (!active.length) return txns;

  return txns.map(tx => {
    const hits = active.filter(e => watchlistMatches(e, tx));
    if (!hits.length) return tx;

    const blocked = hits.some(h => h.severity === 'block');
    const watched = hits.some(h => h.severity === 'watch');

    let score = tx.riskScore;
    const flags = tx.fraudIndicators.filter(f => f !== 'No active fraud signals');

    if (blocked) { score = Math.max(score, 92); flags.push('Blocklisted'); }
    else if (watched) { score = Math.min(100, score + 20); flags.push('Watchlisted'); }

    return {
      ...tx,
      riskScore: score,
      riskLevel: riskLevelFromScore(score),
      fraudIndicators: flags.length ? flags : tx.fraudIndicators,
      watchHit: blocked ? 'block' : (watched ? 'watch' : null),
    };
  });
}

/** Count transactions a single entry currently matches (ignores active flag). */
export function countWatchlistMatches(entry, txns) {
  const probe = { ...entry, active: true };
  let n = 0;
  for (const tx of txns) if (watchlistMatches(probe, tx)) n++;
  return n;
}
